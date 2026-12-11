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
    /// <summary>What a widget looks like, and what it does when you click it.</summary>
    internal abstract class Face : FrameworkElement
    {
        /// <summary>The window it needs, when it is drawn at the given size.</summary>
        public abstract Size Room(double size);
        public abstract void Poke();
        public virtual void Resized() => InvalidateVisual();
        /// <summary>Jump to a moment of its party piece, for --picture.</summary>
        public virtual void Hold(double t) { }
        /// <summary>Being dragged: how far, since the last time it was asked.</summary>
        public virtual void Carried(Vector by) { }

        protected static BitmapSource Picture(string name, int width = 0)
        {
            var b = new BitmapImage();
            b.BeginInit();
            b.StreamSource = new MemoryStream(Res.Bytes(name));
            b.CacheOption = BitmapCacheOption.OnLoad;
            if (width > 0) b.DecodePixelWidth = width;
            b.EndInit();
            b.Freeze();
            return b;
        }
    }

    /// <summary>A thing lying on the desktop. Drag to move it, click to play with it.</summary>
    internal sealed class Widget : Window
    {
        readonly Face face;
        readonly string id;
        readonly uint taskbarCreated = Native.RegisterWindowMessage("TaskbarCreated");
        IntPtr handle;
        Point grab;
        bool held, moved;

        public event Action MenuAsked;
        public event Action ExplorerRestarted;

        public static double Size => Settings.Get("size", 210d);

        /// <param name="slot">Where it goes the first time: down the right edge, then a second column.</param>
        public Widget(string id, Face face, int slot)
        {
            this.id = id;
            this.face = face;
            Title = "Namde " + id;
            WindowStyle = WindowStyle.None;
            AllowsTransparency = true;
            Background = null;
            ResizeMode = ResizeMode.NoResize;
            ShowInTaskbar = false;
            ShowActivated = false;
            Content = face;
            Fit();
            var area = SystemParameters.WorkArea;
            double cell = Size * 1.42;
            int rows = Math.Max(1, (int)(area.Height / cell));
            Left = Settings.Get(id + ".x", area.Right - cell * (slot / rows + 0.5) - Width / 2);
            Top = Settings.Get(id + ".y", area.Top + cell * (slot % rows + 0.5) - Height / 2);
            KeepOnScreen();
            SourceInitialized += (_, __) => Settle();
            Microsoft.Win32.SystemEvents.DisplaySettingsChanged += Moved;
            Closed += (_, __) => Microsoft.Win32.SystemEvents.DisplaySettingsChanged -= Moved;
        }

        void Moved(object o, EventArgs e) => Dispatcher.BeginInvoke(new Action(KeepOnScreen));

        void Fit()
        {
            var r = face.Room(Size);
            Width = r.Width;
            Height = r.Height;
        }

        public void Refit()
        {
            double cx = Left + Width / 2, cy = Top + Height / 2;
            Fit();
            Left = cx - Width / 2;
            Top = cy - Height / 2;
            KeepOnScreen();
            face.Resized();
        }

        /// <summary>Lives with the desktop: below every window, out of Alt+Tab, and
        /// still there when "Show desktop" clears everything else.</summary>
        void Settle()
        {
            handle = new WindowInteropHelper(this).Handle;
            Native.SetWindowLong(handle, Native.GWL_EXSTYLE, Native.GetWindowLong(handle, Native.GWL_EXSTYLE) | Native.WS_EX_TOOLWINDOW | Native.WS_EX_NOACTIVATE);
            Native.SetWindowLongPtr(handle, Native.GWLP_HWNDPARENT, Native.FindWindow("Progman", null));
            Native.SetWindowPos(handle, Native.HWND_BOTTOM, 0, 0, 0, 0, Native.SWP_NOMOVE | Native.SWP_NOSIZE | Native.SWP_NOACTIVATE);
            HwndSource.FromHwnd(handle).AddHook(Hook);
        }

        IntPtr Hook(IntPtr h, int msg, IntPtr w, IntPtr l, ref bool handled)
        {
            if (msg == 0x0046) // WM_WINDOWPOSCHANGING: never climb above a real window
            {
                var pos = System.Runtime.InteropServices.Marshal.PtrToStructure<Native.WINDOWPOS>(l);
                pos.after = Native.HWND_BOTTOM;
                pos.flags &= ~Native.SWP_NOZORDER;
                System.Runtime.InteropServices.Marshal.StructureToPtr(pos, l, false);
            }
            else if (msg == (int)taskbarCreated)
            {
                Native.SetWindowLongPtr(handle, Native.GWLP_HWNDPARENT, Native.FindWindow("Progman", null));
                ExplorerRestarted?.Invoke();
            }
            return IntPtr.Zero;
        }

        /// <summary>At least half of it stays where it can be reached.</summary>
        void KeepOnScreen()
        {
            double l = SystemParameters.VirtualScreenLeft, t = SystemParameters.VirtualScreenTop;
            Left = Math.Max(l - Width / 4, Math.Min(l + SystemParameters.VirtualScreenWidth - Width * 0.75, Left));
            Top = Math.Max(t - Height / 4, Math.Min(t + SystemParameters.VirtualScreenHeight - Height * 0.75, Top));
        }

        protected override void OnMouseLeftButtonDown(MouseButtonEventArgs e)
        {
            grab = e.GetPosition(this);
            held = true;
            moved = false;
            CaptureMouse();
        }

        protected override void OnMouseMove(MouseEventArgs e)
        {
            if (!held) return;
            var d = e.GetPosition(this) - grab;
            if (!moved && d.Length < 5) return;
            moved = true;
            Left += d.X;
            Top += d.Y;
            face.Carried(d);
        }

        protected override void OnMouseLeftButtonUp(MouseButtonEventArgs e)
        {
            if (!held) return;
            held = false;
            ReleaseMouseCapture();
            if (!moved)
            {
                face.Poke();
                return;
            }
            KeepOnScreen();
            Settings.Set(id + ".x", Left);
            Settings.Set(id + ".y", Top);
        }

        protected override void OnMouseRightButtonUp(MouseButtonEventArgs e) => MenuAsked?.Invoke();
    }
}
