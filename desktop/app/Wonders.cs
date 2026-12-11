using System;
using System.Collections.Generic;
using System.Globalization;
using System.Net;
using System.Web.Script.Serialization;
using System.Windows;
using System.Windows.Forms;
using System.Windows.Media;
using System.Windows.Threading;

namespace Namde
{
    /// <summary>The snow globe. Any good shake sets the confetti off, not just a click.</summary>
    internal sealed class GlobeFace : FilmFace
    {
        double shaken;
        Vector last;

        public GlobeFace() : base("globe", 96, 400, 500, 1.7, 6, t => t) { }

        public override void Carried(Vector by)
        {
            // only a change of direction counts: carrying it across the desktop is not a shake
            shaken = shaken * 0.96 + (by - last).Length;
            last = by;
            if (shaken < 90) return;
            shaken = 0;
            Poke();
        }
    }

    /// <summary>
    /// Glass, filled with crimson to the level of the battery. Photographed at every
    /// level and every lean, so the sloshing is real physics choosing pictures.
    /// </summary>
    internal sealed class TankFace : FilmFace
    {
        const int Levels = 11, Leans = 15;
        const double Widest = 0.42;
        static readonly Typeface Figures = new Typeface(new FontFamily(new Uri("pack://application:,,,/Namde;component/"), "./#Namde Text"), FontStyles.Normal, FontWeights.Normal, FontStretches.Normal);
        readonly DispatcherTimer look = new DispatcherTimer { Interval = TimeSpan.FromSeconds(30) };
        double lean, speed, level = 1;
        bool moving, plugged;
        DateTime then;

        public TankFace() : base("tank", Levels * Leans, 400, 444, 1.3, 1, t => t)
        {
            Read();
            look.Tick += (_, __) => Read();
            look.Start();
        }

        void Read()
        {
            var p = SystemInformation.PowerStatus;
            // a desktop computer has no battery, and is always full
            plugged = (p.BatteryChargeStatus & BatteryChargeStatus.NoSystemBattery) != 0 || p.BatteryLifePercent > 1;
            double now = plugged ? 1 : p.BatteryLifePercent;
            if (Math.Abs(now - level) < 0.004) return;
            level = now;
            InvalidateVisual();
        }

        public override void Hold(double t)
        {
            level = t;
            lean = 0.2;
            plugged = false;
            InvalidateVisual();
        }

        public override void Poke() => Push((DateTime.Now.Millisecond & 1) == 0 ? 3.4 : -3.4);
        public override void Carried(Vector by) => Push(-by.X * 0.05);

        void Push(double by)
        {
            speed = Math.Max(-6, Math.Min(6, speed + by));
            if (moving) return;
            moving = true;
            then = DateTime.Now;
            CompositionTarget.Rendering += Step;
        }

        void Step(object o, EventArgs e)
        {
            double dt = Math.Min(0.05, (DateTime.Now - then).TotalSeconds);
            then = DateTime.Now;
            // in small steps, so a slow frame cannot make it explode
            for (int i = 0; i < 4; i++)
            {
                speed += (-lean * 110 - speed * 1.5) * dt / 4;
                lean = Math.Max(-Widest, Math.Min(Widest, lean + speed * dt / 4));
            }
            if (Math.Abs(lean) < 0.012 && Math.Abs(speed) < 0.1)
            {
                moving = false;
                lean = speed = 0;
                CompositionTarget.Rendering -= Step;
            }
            InvalidateVisual();
        }

        protected override void OnRender(DrawingContext dc)
        {
            int l = (int)Math.Round(level * (Levels - 1)), k = (int)Math.Round((lean / Widest + 1) / 2 * (Leans - 1));
            dc.DrawImage(Frame(l * Leans + k), new Rect(0, 0, ActualWidth, ActualHeight));
            if (plugged) return;
            var t = new FormattedText(Math.Round(level * 100).ToString(CultureInfo.InvariantCulture), CultureInfo.InvariantCulture, System.Windows.FlowDirection.LeftToRight, Figures, ActualWidth * 0.17, Brushes.White, 1);
            dc.PushOpacity(0.92);
            dc.DrawText(t, new Point((ActualWidth - t.Width) / 2, ActualHeight * 0.31 - t.Height / 2));
            dc.Pop();
        }
    }

    /// <summary>A thundercloud over twenty-two yards. It rains when it is raining at the Chinnaswamy.</summary>
    internal sealed class StormFace : FilmFace
    {
        /// <summary>Open-Meteo: free, no key, and told nothing but where the ground is.</summary>
        const string Sky = "https://api.open-meteo.com/v1/forecast?latitude=12.9788&longitude=77.5996&current=precipitation,weather_code";
        readonly DispatcherTimer ask = new DispatcherTimer { Interval = TimeSpan.FromMinutes(15) };

        public StormFace() : base("storm", 90, 448, 434, 1.6, 6.5, t => t)
        {
            Soft = 0.07;
            ask.Tick += (_, __) => Ask();
            // asked only once it is really on a desktop, never for a picture
            Loaded += (_, __) =>
            {
                Ask();
                ask.Start();
            };
            Unloaded += (_, __) =>
            {
                ask.Stop();
                Again = false;
            };
        }

        async void Ask()
        {
            try
            {
                ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
                using (var web = new WebClient())
                {
                    var d = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(await web.DownloadStringTaskAsync(Sky));
                    if (!(d["current"] is Dictionary<string, object> now)) return;
                    Again = Convert.ToDouble(now["precipitation"]) > 0 || Convert.ToInt32(now["weather_code"]) >= 95;
                    if (Again && IsLoaded) Poke();
                }
            }
            catch (Exception e) when (e is WebException || e is KeyNotFoundException || e is ArgumentException || e is InvalidOperationException || e is FormatException || e is InvalidCastException)
            {
                // offline: stay dry
            }
        }
    }
}
