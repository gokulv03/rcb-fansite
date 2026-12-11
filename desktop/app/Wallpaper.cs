using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using System.Windows.Threading;
using Microsoft.Web.WebView2.Core;
using Microsoft.Win32;

namespace Namde
{
    /// <summary>
    /// The night ground, drawn behind the desktop icons. The real wallpaper is
    /// never changed; switching this off simply uncovers it again.
    /// </summary>
    internal sealed class Wallpaper
    {
        /// <summary>One window per display, each holding a page.</summary>
        sealed class Pane : NativeWindow
        {
            public Screen Screen;
            public CoreWebView2Controller Page;
        }

        const string Home = "https://namde.example/";
        readonly List<Pane> panes = new List<Pane>();
        readonly DispatcherTimer watch = new DispatcherTimer { Interval = TimeSpan.FromSeconds(1) };
        readonly DispatcherTimer later = new DispatcherTimer { Interval = TimeSpan.FromSeconds(2) };
        CoreWebView2Environment env;
        bool locked, still;
        string drawnFor = "";
        int run;

        static string Layout() => string.Join(";", Screen.AllScreens.Select(s => s.DeviceName + s.Bounds));

        /// <summary>Switched on, including while it is waiting to be redrawn.</summary>
        public bool Running { get; private set; }
        bool opened;
        public event Action<string> Failed;

        public Wallpaper()
        {
            watch.Tick += (_, __) => Rest();
            SystemEvents.SessionSwitch += (_, e) =>
            {
                if (e.Reason == SessionSwitchReason.SessionLock) locked = true;
                if (e.Reason == SessionSwitchReason.SessionUnlock) locked = false;
            };
            var ui = Dispatcher.CurrentDispatcher;
            later.Tick += (_, __) =>
            {
                later.Stop();
                Start();
            };
            // Explorer announces this when we ask it to make room, too, so only a real change counts
            SystemEvents.DisplaySettingsChanged += (_, __) => ui.BeginInvoke(new Action(() =>
            {
                if (Layout() != drawnFor) Reattach();
            }));
        }

        public async void Start()
        {
            later.Stop();
            if (opened) return;
            Running = true;
            if (Native.FindWindow("Progman", null) == IntPtr.Zero)
            {
                // Explorer is restarting; try again in a moment
                later.Start();
                return;
            }
            opened = true;
            drawnFor = Layout();
            int mine = ++run;
            try
            {
                if (env == null)
                {
                    string home = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Namde");
                    string bin = Path.Combine(home, "bin"), loader = Path.Combine(bin, "WebView2Loader.dll");
                    Directory.CreateDirectory(bin);
                    if (!File.Exists(loader)) File.WriteAllBytes(loader, Res.Bytes("lib/WebView2Loader.dll"));
                    CoreWebView2Environment.SetLoaderDllFolderPath(bin);
                    env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(home, "page"));
                }
                foreach (var screen in Screen.AllScreens)
                {
                    if (mine != run) return;
                    await Open(screen, mine);
                }
                if (mine != run) return;
                watch.Start();
                Rest();
            }
            catch (Exception) when (mine != run)
            {
                // switched off, or begun again, while this one was still opening
            }
            catch (WebView2RuntimeNotFoundException)
            {
                Stop();
                Failed?.Invoke("It needs Microsoft Edge WebView2, which comes with Windows 11. The ball works without it.");
            }
            catch (Exception e) when (e is COMException || e is IOException || e is UnauthorizedAccessException || e is InvalidOperationException)
            {
                Stop();
                Failed?.Invoke(e.Message);
            }
        }

        async System.Threading.Tasks.Task Open(Screen screen, int mine)
        {
            var pane = new Pane { Screen = screen };
            // on the list before anything can go wrong, so that Stop always finds it
            panes.Add(pane);
            Attach(pane);
            var page = await env.CreateCoreWebView2ControllerAsync(pane.Handle);
            if (mine != run)
            {
                page.Close();
                return;
            }
            pane.Page = page;
            page.DefaultBackgroundColor = System.Drawing.Color.FromArgb(3, 3, 3);
            page.Bounds = new System.Drawing.Rectangle(0, 0, screen.Bounds.Width, screen.Bounds.Height);
            var web = page.CoreWebView2;
            web.Settings.AreDevToolsEnabled = false;
            web.Settings.AreDefaultContextMenusEnabled = false;
            web.Settings.IsStatusBarEnabled = false;
            // every file comes out of the exe; nothing is fetched
            web.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
            web.WebResourceRequested += (_, e) =>
            {
                string name = e.Request.Uri.StartsWith(Home) ? new Uri(e.Request.Uri).AbsolutePath.Trim('/') : "";
                var data = name == "" ? null : Res.Open("web/" + name);
                e.Response = data == null
                    ? env.CreateWebResourceResponse(null, 404, "Not found", "")
                    : env.CreateWebResourceResponse(data, 200, "OK", "Content-Type: " + (name.EndsWith(".html") ? "text/html" : name.EndsWith(".js") ? "text/javascript" : "font/woff2"));
            };
            web.NavigationCompleted += (_, __) => Tell(web);
            web.ProcessFailed += (_, __) => Dispatcher.CurrentDispatcher.BeginInvoke(new Action(() =>
            {
                if (mine == run) Reattach();
            }));
            web.Navigate(Home + "index.html");
        }

        /// <summary>Slip a window in between the desktop picture and its icons.</summary>
        static void Attach(Pane pane)
        {
            var progman = Native.FindWindow("Progman", null);
            if (progman == IntPtr.Zero) throw new InvalidOperationException("Windows has no desktop to draw on just now.");
            // asks Explorer to split the icons from the picture, as it does when fading between wallpapers
            Native.SendMessageTimeout(progman, 0x052C, new IntPtr(0xD), new IntPtr(1), 0, 1000, out _);

            var r = pane.Screen.Bounds;
            var all = SystemInformation.VirtualScreen;
            // from Windows 11 24H2 the layers live inside Progman; before that, in a WorkerW beside it
            bool layered = (Native.GetWindowLong(progman, Native.GWL_EXSTYLE) & Native.WS_EX_NOREDIRECTIONBITMAP) != 0;
            IntPtr parent = progman, icons = IntPtr.Zero;
            if (layered) icons = Native.FindWindowEx(progman, IntPtr.Zero, "SHELLDLL_DefView", null);
            else
            {
                Native.EnumWindows((h, _) =>
                {
                    if (Native.FindWindowEx(h, IntPtr.Zero, "SHELLDLL_DefView", null) == IntPtr.Zero) return true;
                    var behind = Native.FindWindowEx(IntPtr.Zero, h, "WorkerW", null);
                    if (behind != IntPtr.Zero) parent = behind;
                    return false;
                }, IntPtr.Zero);
            }
            pane.CreateHandle(new CreateParams
            {
                Caption = "Namde wallpaper",
                Parent = parent,
                Style = Native.WS_CHILD | Native.WS_CLIPCHILDREN | Native.WS_CLIPSIBLINGS,
                ExStyle = Native.WS_EX_NOACTIVATE | (layered ? Native.WS_EX_LAYERED : 0),
                X = r.X - all.X,
                Y = r.Y - all.Y,
                Width = r.Width,
                Height = r.Height,
            });
            if (layered) Native.SetLayeredWindowAttributes(pane.Handle, 0, 255, 2);
            Native.SetWindowPos(pane.Handle, icons, r.X - all.X, r.Y - all.Y, r.Width, r.Height, Native.SWP_NOACTIVATE | Native.SWP_SHOWWINDOW);
        }

        /// <summary>Draw nothing when nobody can see it; hold still when running on battery.</summary>
        void Rest()
        {
            foreach (var p in panes)
            {
                if (!Native.IsWindow(p.Handle))
                {
                    Reattach();
                    return;
                }
                bool seen = !locked && !Covered(p.Screen);
                if (p.Page.IsVisible == seen) continue;
                p.Page.IsVisible = seen;
                // out of sight, the page gives its memory back as well
                p.Page.CoreWebView2.MemoryUsageTargetLevel = seen ? CoreWebView2MemoryUsageTargetLevel.Normal : CoreWebView2MemoryUsageTargetLevel.Low;
                if (seen) Tell(p.Page.CoreWebView2);
                else Doze(p.Page);
            }
            bool battery = SystemInformation.PowerStatus.PowerLineStatus == PowerLineStatus.Offline;
            if (battery == still) return;
            still = battery;
            foreach (var p in panes)
                if (p.Page.IsVisible) Tell(p.Page.CoreWebView2);
        }

        static async void Doze(CoreWebView2Controller page)
        {
            try { await page.CoreWebView2.TrySuspendAsync(); }
            catch (Exception e) when (e is COMException || e is InvalidOperationException) { } // shown again, or closed, meanwhile
        }

        void Tell(CoreWebView2 web) => web.PostWebMessageAsString(still ? "still" : "go");

        static bool Covered(Screen s)
        {
            var a = s.WorkingArea;
            bool hit = false;
            Native.EnumWindows((h, _) =>
            {
                if (!Native.IsWindowVisible(h) || Native.IsIconic(h)) return true;
                int ex = Native.GetWindowLong(h, Native.GWL_EXSTYLE);
                if ((ex & (Native.WS_EX_TRANSPARENT | Native.WS_EX_TOOLWINDOW)) != 0) return true;
                if (Native.DwmGetWindowAttribute(h, 14, out int cloaked, 4) == 0 && cloaked != 0) return true;
                Native.GetWindowRect(h, out var r);
                if (r.Left > a.Left + 4 || r.Top > a.Top + 4 || r.Right < a.Right - 4 || r.Bottom < a.Bottom - 4) return true;
                string cls = Native.ClassOf(h);
                if (cls == "Progman" || cls == "WorkerW") return true;
                hit = true;
                return false;
            }, IntPtr.Zero);
            return hit;
        }

        public void Reattach()
        {
            if (!Running) return;
            Close();
            later.Stop();
            later.Start();
        }

        public void Stop()
        {
            Running = false;
            later.Stop();
            Close();
        }

        void Close()
        {
            run++;
            opened = false;
            watch.Stop();
            foreach (var p in panes)
            {
                try { p.Page?.Close(); }
                catch (Exception e) when (e is COMException || e is InvalidOperationException) { }
                if (Native.IsWindow(p.Handle)) p.DestroyHandle();
            }
            panes.Clear();
        }
    }
}
