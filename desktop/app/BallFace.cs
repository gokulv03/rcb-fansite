using System;
using System.Globalization;
using System.IO;
using System.Windows;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Threading;

namespace Namde
{
    /// <summary>
    /// Draws the ball. The leather is photographed in advance; the stamp is real
    /// type, mapped onto the sphere point by point so it curves and turns with it.
    /// </summary>
    internal sealed class BallFace : Face
    {
        // the pose the frames were shot in: see desktop/art/main.ts
        const double Tilt = 0.611, Roll = 0.3, Fill = 0.48;
        const int Frames = 48;

        static readonly Typeface Heavy = Face("Stamp"), Light = Face("Text");
        static Typeface Face(string n) =>
            new Typeface(new FontFamily(new Uri("pack://application:,,,/Namde;component/"), "./#Namde " + n), FontStyles.Normal, FontWeights.Normal, FontStretches.Normal);

        readonly BitmapSource rest = Picture("ball/rest.png");
        readonly ImageBrush foil = new ImageBrush(Picture("ball/foil.jpg")) { Stretch = Stretch.UniformToFill };
        readonly BitmapSource[] turns = new BitmapSource[Frames];
        readonly DispatcherTimer tidy = new DispatcherTimer { Interval = TimeSpan.FromSeconds(40) };
        readonly DispatcherTimer pulse = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(66) };
        readonly DateTime born = DateTime.Now;
        Stamp stamp;
        PathGeometry type;
        double turn;
        DateTime spun;
        bool spinning;

        public BallFace()
        {
            foil.Freeze();
            RenderOptions.SetBitmapScalingMode(this, BitmapScalingMode.HighQuality);
            // the spin frames are only worth their memory while the ball is being played with
            tidy.Tick += (_, __) =>
            {
                tidy.Stop();
                Array.Clear(turns, 0, Frames);
            };
            pulse.Tick += (_, __) => InvalidateVisual();
        }

        /// <summary>Room around the ball for its shadow, and for the match-day glow.</summary>
        public override Size Room(double size) => new Size(size * 1.5, size * 1.5);

        public Stamp Stamp
        {
            get => stamp;
            set
            {
                if (type != null && stamp.Equals(value)) return;
                stamp = value;
                type = Lettering(value);
                pulse.IsEnabled = value.Lit;
                InvalidateVisual();
            }
        }

        public override void Hold(double t)
        {
            turn = t;
            spinning = true;
            InvalidateVisual();
        }

        public override void Resized()
        {
            Array.Clear(turns, 0, Frames);
            InvalidateVisual();
        }

        public override void Poke()
        {
            spun = DateTime.Now;
            tidy.Stop();
            if (spinning) return;
            spinning = true;
            CompositionTarget.Rendering += Step;
        }

        void Step(object o, EventArgs e)
        {
            // three turns, quick out of the fingers and slow to settle
            double t = Math.Min(1, (DateTime.Now - spun).TotalSeconds / 3.4);
            turn = 3 * (1 - Math.Pow(1 - t, 3.2));
            if (t >= 1)
            {
                turn = 0;
                spinning = false;
                CompositionTarget.Rendering -= Step;
                tidy.Start();
            }
            InvalidateVisual();
        }

        /// <summary>The wording, set flat. One unit is one ball radius; the centre is the origin.</summary>
        static PathGeometry Lettering(Stamp s)
        {
            Geometry Set(string text, Typeface f, double tall, double widest, double baseline)
            {
                var g = new FormattedText(text, CultureInfo.InvariantCulture, FlowDirection.LeftToRight, f, 100, Brushes.Black, 1).BuildGeometry(new Point());
                var b = g.Bounds;
                double k = Math.Min(tall / 100, widest / b.Width);
                g = g.CloneCurrentValue();
                var m = Matrix.Identity;
                m.Translate(-b.X - b.Width / 2, 0);
                m.Scale(k, k);
                // sit each line on its baseline
                double foot = new FormattedText(text, CultureInfo.InvariantCulture, FlowDirection.LeftToRight, f, 100, Brushes.Black, 1).Baseline * k;
                m.Translate(0, baseline - foot);
                g.Transform = new MatrixTransform(m);
                return g;
            }
            var all = new GeometryGroup { FillRule = FillRule.Nonzero };
            all.Children.Add(Set(s.Big, Heavy, 0.98, 1.2, 0.14));
            all.Children.Add(new RectangleGeometry(new Rect(-0.3, 0.232, 0.6, 0.011)));
            all.Children.Add(Set(s.Small, Light, 0.18, 1.16, 0.405));
            var flat = all.GetFlattenedPathGeometry(0.0015, ToleranceType.Absolute);
            flat.Freeze();
            return flat;
        }

        /// <summary>Wrap the wording round the ball at the given turn. Null when it has gone behind.</summary>
        Geometry Wrapped(double turns, Point c, double r, out double facing)
        {
            double theta = turns * Math.PI * 2;
            double sT = Math.Sin(Tilt), cT = Math.Cos(Tilt), sR = Math.Sin(Roll), cR = Math.Cos(Roll);
            bool seen = true;
            Point Map(Point q)
            {
                // a step across the leather from the stamp's centre, as a turn and a climb
                double lat = Tilt - q.Y, lon = theta + q.X / Math.Cos(Tilt);
                double x = Math.Cos(lat) * Math.Sin(lon), y = Math.Sin(lat), z = Math.Cos(lat) * Math.Cos(lon);
                double y2 = y * cT - z * sT, z2 = y * sT + z * cT;
                if (z2 < 0.06) seen = false;
                return new Point(c.X + r * (x * cR - y2 * sR), c.Y - r * (x * sR + y2 * cR));
            }
            facing = sT * sT + cT * cT * Math.Cos(theta);
            if (facing < 0.1) return null;
            var g = new StreamGeometry { FillRule = FillRule.Nonzero };
            using (var o = g.Open())
                foreach (var f in type.Figures)
                {
                    seen = true;
                    var start = Map(f.StartPoint);
                    var pts = new PointCollection();
                    foreach (var seg in f.Segments)
                    {
                        if (seg is PolyLineSegment p) foreach (var q in p.Points) pts.Add(Map(q));
                        else if (seg is LineSegment l) pts.Add(Map(l.Point));
                    }
                    if (!seen) continue;
                    o.BeginFigure(start, true, true);
                    o.PolyLineTo(pts, false, false);
                }
            g.Freeze();
            return g;
        }

        protected override void OnRender(DrawingContext dc)
        {
            double w = ActualWidth > 0 ? ActualWidth : Width, d = w / 1.5, r = d / 2;
            var c = new Point(w / 2, w / 2);

            if (stamp.Lit)
            {
                double beat = 0.72 + 0.28 * Math.Sin((DateTime.Now - born).TotalSeconds * 2.2);
                var glow = new RadialGradientBrush();
                foreach (var (at, a) in new[] { (0.6, 0.95), (0.7, 0.5), (0.82, 0.16), (1.0, 0.0) })
                    glow.GradientStops.Add(new GradientStop(Color.FromArgb((byte)(255 * a * beat), 255, 26, 14), at));
                dc.DrawEllipse(glow, null, c, w / 2, w / 2);
            }
            else
            {
                var shade = new RadialGradientBrush(Color.FromArgb(150, 0, 0, 0), Color.FromArgb(0, 0, 0, 0));
                dc.DrawEllipse(shade, null, new Point(c.X + r * 0.08, c.Y + r * 0.2), r * 1.2, r * 1.18);
            }

            double side = r / Fill;
            var box = new Rect(c.X - side / 2, c.Y - side / 2, side, side);
            if (!spinning) dc.DrawImage(rest, box);
            else
            {
                int i = (int)Math.Round(turn * Frames) % Frames;
                double dpi = PresentationSource.FromVisual(this)?.CompositionTarget?.TransformToDevice.M11 ?? 1;
                var pic = turns[i] ?? (turns[i] = Picture($"ball/turn{i:00}.jpg", Math.Min(560, (int)(side * dpi))));
                dc.DrawEllipse(new ImageBrush(pic) { ViewportUnits = BrushMappingMode.Absolute, Viewport = box }, null, c, r * 1.004, r * 1.004);
            }

            if (type == null) return;
            var ink = Wrapped(spinning ? turn : 0, c, r, out double facing);
            if (ink == null) return;
            double seen = Math.Min(1, (facing - 0.1) / 0.4);
            // pressed in: a dark lip above, a lit one below, gold in the hollow
            dc.PushOpacity(seen);
            dc.PushTransform(new TranslateTransform(-r * 0.004, -r * 0.009));
            dc.DrawGeometry(new SolidColorBrush(Color.FromArgb(170, 24, 0, 4)), null, ink);
            dc.Pop();
            dc.PushTransform(new TranslateTransform(r * 0.003, r * 0.007));
            dc.DrawGeometry(new SolidColorBrush(Color.FromArgb(70, 255, 150, 140)), null, ink);
            dc.Pop();
            dc.DrawGeometry(foil, null, ink);
            dc.Pop();
        }
    }
}
