using System;
using System.Globalization;
using System.Linq;
using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Threading;

namespace Namde
{
    /// <summary>
    /// A prop photographed from every side: a sharp still at rest, and a film for
    /// when it is played with. Frames are decoded one at a time, so a film costs
    /// no memory while nobody is watching.
    /// </summary>
    internal class FilmFace : Face
    {
        readonly string name;
        readonly int frames, w, h;
        readonly double tall, seconds;
        readonly Func<double, double> ease;
        readonly BitmapSource rest;
        readonly byte[] line;
        WriteableBitmap film;
        int showing = -1;
        DateTime began;
        bool playing;
        /// <summary>Keep playing it from the top.</summary>
        protected bool Again;
        /// <summary>The share of the film spent fading out of the still, and back into it.</summary>
        protected double Soft;
        double fade = 1;

        /// <param name="tall">Its height, next to a ball of height 1.</param>
        /// <param name="ease">Maps time through the film to progress, both 0 to 1.</param>
        public FilmFace(string name, int frames, int w, int h, double tall, double seconds, Func<double, double> ease)
        {
            this.name = name;
            this.frames = frames;
            this.w = w;
            this.h = h;
            this.tall = tall;
            this.seconds = seconds;
            this.ease = ease;
            if (Res.Has("props/" + name + ".png")) rest = Picture("props/" + name + ".png");
            line = new byte[w * h * 4];
            RenderOptions.SetBitmapScalingMode(this, BitmapScalingMode.HighQuality);
        }

        public override Size Room(double size) => new Size(size * tall * w / h, size * tall);

        /// <summary>Load one frame: colour already over black, and its transparency beside it.</summary>
        protected ImageSource Frame(int i)
        {
            if (i == 0 && rest != null) return rest;
            if (i == showing) return film;
            if (film == null) film = new WriteableBitmap(w, h, 96, 96, PixelFormats.Pbgra32, null);
            var colour = new FormatConvertedBitmap(Picture($"props/{name}.{i:000}.jpg"), PixelFormats.Bgr32, null, 0);
            var mask = new FormatConvertedBitmap(Picture($"props/{name}.{i:000}a.jpg"), PixelFormats.Gray8, null, 0);
            var a = new byte[w * h];
            colour.CopyPixels(line, w * 4, 0);
            mask.CopyPixels(a, w, 0);
            for (int p = 0, q = 0; p < a.Length; p++, q += 4)
            {
                byte k = a[p] < 5 ? (byte)0 : a[p]; // jpeg leaves a faint mist in the empty parts
                line[q] = Math.Min(line[q], k);
                line[q + 1] = Math.Min(line[q + 1], k);
                line[q + 2] = Math.Min(line[q + 2], k);
                line[q + 3] = k;
            }
            film.WritePixels(new Int32Rect(0, 0, w, h), line, w * 4, 0);
            showing = i;
            return film;
        }

        double at;
        bool first;

        public override void Hold(double t)
        {
            at = t;
            InvalidateVisual();
        }

        public override void Poke()
        {
            if (playing) return;
            playing = first = true;
            began = DateTime.Now;
            CompositionTarget.Rendering += Step;
        }

        void Step(object o, EventArgs e)
        {
            double t = Math.Min(1, (DateTime.Now - began).TotalSeconds / seconds);
            at = t >= 1 ? 0 : ease(t);
            if (Soft > 0) fade = Math.Min(first ? t / Soft : 1, Again ? 1 : (1 - t) / Soft);
            if (t >= 1 && Again && IsVisible)
            {
                first = false;
                began = DateTime.Now;
                return;
            }
            if (t >= 1)
            {
                fade = 1;
                playing = false;
                CompositionTarget.Rendering -= Step;
                film = null;
                showing = -1;
            }
            InvalidateVisual();
        }

        protected override void OnRender(DrawingContext dc)
        {
            var box = new Rect(0, 0, ActualWidth, ActualHeight);
            int i = (int)(at * frames) % frames;
            if (Soft > 0 && fade < 1)
            {
                dc.DrawImage(rest, box);
                if (i == 0) return;
                dc.PushOpacity(Math.Max(0, fade));
                dc.DrawImage(Frame(i), box);
                dc.Pop();
            }
            else dc.DrawImage(Frame(i), box);
        }
    }

    /// <summary>The toss. It goes up, and you find out.</summary>
    internal sealed class CoinFace : FilmFace
    {
        const int Frames_ = 48;
        static readonly Random luck = new Random();
        DateTime began;
        bool flying, bowl, was;
        double angle, rise;

        public CoinFace() : base("coin", Frames_, 448, 448, 1, 1, t => t) { }

        // the coin is as tall as the ball, with the same again above it to be tossed into
        public override Size Room(double size) => new Size(size * 1.25, size * 2);

        public override void Hold(double t)
        {
            angle = t;
            rise = 0;
            InvalidateVisual();
        }

        public override void Poke()
        {
            if (flying) return;
            flying = true;
            was = bowl;
            bowl = luck.Next(2) == 1;
            began = DateTime.Now;
            CompositionTarget.Rendering += Step;
        }

        void Step(object o, EventArgs e)
        {
            double t = Math.Min(1, (DateTime.Now - began).TotalSeconds / 1.5);
            double from = was ? 0.5 : 0, to = 5 + (bowl ? 0.5 : 0);
            // up and down under gravity, then one small bounce
            rise = t < 0.82 ? 4 * (t / 0.82) * (1 - t / 0.82) : 0.28 * 4 * ((t - 0.82) / 0.18) * (1 - (t - 0.82) / 0.18) * 0.2;
            angle = from + (to - from) * Math.Min(1, t / 0.82);
            if (t >= 1)
            {
                flying = false;
                rise = 0;
                angle = bowl ? 0.5 : 0;
                CompositionTarget.Rendering -= Step;
            }
            InvalidateVisual();
        }

        protected override void OnRender(DrawingContext dc)
        {
            double size = ActualHeight / 2, d = size * (1 + 0.16 * rise);
            double x = ActualWidth / 2, y = ActualHeight - size / 2 - rise * (ActualHeight - size) * 0.94;
            int i = (int)Math.Round(angle * Frames_) % Frames_;
            dc.DrawImage(Frame(i), new Rect(x - d / 2, y - d / 2, d, d));
        }
    }

    /// <summary>A floodlight that tells the time. Click it and the power comes back on, bank by bank.</summary>
    internal sealed class BoardFace : Face
    {
        const int Cols = 25, Rows = 9;
        const double Aspect = 882.0 / 770;
        /// <summary>Lamp radius as a share of the picture's width.</summary>
        const double Bulb = 0.0165;

        static readonly string[] Figures =
        {
            "0110100110011001100110010110", "0010011000100010001000100111", "0110100100010010010010001111", "1110000100010110000100011110",
            "0001001101011001111100010001", "1111100011100001000110010110", "0110100010001110100110010110", "1111000100010010001001000100",
            "0110100110010110100110010110", "0110100110010111000100010110",
        };
        static readonly int[] Columns = { 1, 6, 15, 20 };

        readonly BitmapSource off = Picture("props/board.off.png"), on = Picture("props/board.on.png");
        readonly double[] at = System.Text.Encoding.ASCII.GetString(Res.Bytes("props/board.txt")).Split(' ').Select(x => double.Parse(x, CultureInfo.InvariantCulture)).ToArray();
        readonly RadialGradientBrush halo = new RadialGradientBrush();
        readonly DispatcherTimer tick = new DispatcherTimer { Interval = TimeSpan.FromSeconds(1) };
        DateTime began;
        bool warming;
        double since = 9;
        string time;

        public BoardFace()
        {
            foreach (var (o, a) in new[] { (0.0, 0.5), (0.2, 0.3), (0.45, 0.1), (1.0, 0.0) })
                halo.GradientStops.Add(new GradientStop(Color.FromArgb((byte)(255 * a), 255, 205, 140), o));
            halo.Freeze();
            RenderOptions.SetBitmapScalingMode(this, BitmapScalingMode.HighQuality);
            time = Now();
            tick.Tick += (_, __) =>
            {
                if (time == Now()) return;
                time = Now();
                InvalidateVisual();
            };
            tick.Start();
        }

        /// <summary>The hour the way this computer shows it, 12 or 24.</summary>
        static string Now()
        {
            var n = DateTime.Now;
            bool full = CultureInfo.CurrentCulture.DateTimeFormat.ShortTimePattern.Contains("H");
            int h = full ? n.Hour : (n.Hour + 11) % 12 + 1;
            return (full ? h.ToString("00") : h.ToString().PadLeft(2)) + n.Minute.ToString("00");
        }

        public override Size Room(double size) => new Size(size * 1.2 * Aspect, size * 1.2);

        public override void Hold(double t)
        {
            since = t * 2.6;
            InvalidateVisual();
        }

        public override void Poke()
        {
            began = DateTime.Now;
            if (warming) return;
            warming = true;
            CompositionTarget.Rendering += Step;
        }

        void Step(object o, EventArgs e)
        {
            since = (DateTime.Now - began).TotalSeconds;
            if (since > 2.6)
            {
                warming = false;
                CompositionTarget.Rendering -= Step;
            }
            InvalidateVisual();
        }

        bool Spells(int c, int r)
        {
            int y = r - 1;
            if (y < 0 || y > 6) return false;
            if (c == 12) return y == 2 || y == 4;
            for (int i = 0; i < 4; i++)
                if (c >= Columns[i] && c < Columns[i] + 4) return time[i] != ' ' && Figures[time[i] - '0'][y * 4 + c - Columns[i]] == '1';
            return false;
        }

        bool Lit(int c, int r)
        {
            if (since >= 2.2) return Spells(c, r);
            if (since < 0.35) return false; // the cut
            // banks of five come on one after another, each with a stutter
            double s = since - 0.35 - c / 5 * 0.17 - (r % 3) * 0.02;
            if (s < 0) return false;
            if (s > 0.06 && s < 0.12) return false;
            return since < 1.75 || Spells(c, r) || since < 1.75 + (Cols - c) * 0.016;
        }

        protected override void OnRender(DrawingContext dc)
        {
            double w = ActualWidth, h = ActualHeight, r = Bulb * w;
            var box = new Rect(0, 0, w, h);
            dc.DrawImage(off, box);
            var lit = new GeometryGroup { FillRule = FillRule.Nonzero };
            for (int y = 0, i = 0; y < Rows; y++)
                for (int c = 0; c < Cols; c++, i += 2)
                    if (Lit(c, y)) lit.Children.Add(new EllipseGeometry(new Point(at[i] * w, at[i + 1] * h), r, r));
            if (lit.Children.Count == 0) return;
            dc.PushClip(lit);
            dc.DrawImage(on, box);
            dc.Pop();
            foreach (EllipseGeometry g in lit.Children) dc.DrawEllipse(halo, null, g.Center, r * 4, r * 4);
        }
    }

    internal static class Collection
    {
        /// <summary>Quick out of the hand, slow to settle.</summary>
        static double Spin(double t) => 1 - Math.Pow(1 - t, 2.6);

        public static readonly (string Id, string Name, Func<Face> Make)[] All =
        {
            ("mended", "Mended ball", () => new FilmFace("mended", 84, 460, 460, 1.55, 4.4, t => t)),
            ("smash", "Six", () => new FilmFace("smash", 72, 500, 500, 2, 3, t => t)),
            ("globe", "Snow globe", () => new GlobeFace()),
            ("tank", "Full tank", () => new TankFace()),
            ("storm", "Rain delay", () => new StormFace()),
            ("ball", "Match ball", () => new BallFace()),
            ("cup", "The cup", () => new FilmFace("cup", 72, 408, 528, 1.5, 3, Spin)),
            ("coin", "Toss coin", () => new CoinFace()),
            ("stumps", "Stumps", () => new FilmFace("stumps", 84, 408, 514, 1.45, 3.6, t => t)),
            ("clock", "Floodlight clock", () => new BoardFace()),
            ("eighteen", "Eighteen", () => new FilmFace("eighteen", 72, 456, 448, 1.1, 3, Spin)),
        };

        /// <summary>namde --picture out.png id [size] [moment 0-1]: draws a widget to a
        /// file without putting anything on screen. The ball also takes: big small [lit].</summary>
        public static int Picture(string[] a)
        {
            var face = All.First(x => x.Id == (a.Length > 2 ? a[2] : "ball")).Make();
            double size = a.Length > 3 ? double.Parse(a[3], CultureInfo.InvariantCulture) : 420;
            if (face is BallFace ball)
                ball.Stamp = a.Length > 6 ? new Stamp { Big = a[5], Small = a[6], Lit = a.Length > 7 } : Feed.Decide(DateTime.Now, null);
            if (a.Length > 4 && a[4] != "-") face.Hold(double.Parse(a[4], CultureInfo.InvariantCulture));
            var room = face.Room(size);
            face.Width = room.Width;
            face.Height = room.Height;
            face.Measure(room);
            face.Arrange(new Rect(room));
            var bmp = new RenderTargetBitmap((int)room.Width, (int)room.Height, 96, 96, PixelFormats.Pbgra32);
            bmp.Render(face);
            var png = new PngBitmapEncoder();
            png.Frames.Add(BitmapFrame.Create(bmp));
            using (var o = System.IO.File.Create(a[1])) png.Save(o);
            return 0;
        }
    }
}
