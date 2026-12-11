using System;
using System.Collections.Generic;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

namespace Namde
{
    /// <summary>A handful of choices in a text file, nothing else is kept.</summary>
    internal static class Settings
    {
        static readonly string File_ = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Namde", "settings.ini");
        static readonly Dictionary<string, string> values = new Dictionary<string, string>();

        public static void Load()
        {
            if (!File.Exists(File_)) return;
            foreach (var line in File.ReadAllLines(File_))
            {
                int k = line.IndexOf('=');
                if (k > 0) values[line.Substring(0, k).Trim()] = line.Substring(k + 1).Trim();
            }
        }
        public static string Get(string key, string fallback) => values.TryGetValue(key, out var v) ? v : fallback;
        public static bool Get(string key, bool fallback) => Get(key, fallback ? "yes" : "no") == "yes";
        public static double Get(string key, double fallback) =>
            double.TryParse(Get(key, ""), NumberStyles.Float, CultureInfo.InvariantCulture, out var v) ? v : fallback;
        public static void Set(string key, object v)
        {
            values[key] = v is bool b ? (b ? "yes" : "no") : Convert.ToString(v, CultureInfo.InvariantCulture);
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(File_));
                File.WriteAllLines(File_, values.Select(x => x.Key + "=" + x.Value));
            }
            catch (IOException) { }
            catch (UnauthorizedAccessException) { }
        }
    }

    internal static class Res
    {
        public static Stream Open(string name) => Assembly.GetExecutingAssembly().GetManifestResourceStream(name);
        public static bool Has(string name) => Assembly.GetExecutingAssembly().GetManifestResourceInfo(name) != null;
        public static byte[] Bytes(string name)
        {
            using (var s = Open(name))
            using (var m = new MemoryStream())
            {
                s.CopyTo(m);
                return m.ToArray();
            }
        }
    }

    internal static class Program
    {
        [STAThread]
        static int Main(string[] args)
        {
            // the one library we need travels inside the exe
            AppDomain.CurrentDomain.AssemblyResolve += (_, e) =>
                new AssemblyName(e.Name).Name == "Microsoft.Web.WebView2.Core" ? Assembly.Load(Res.Bytes("lib/Microsoft.Web.WebView2.Core.dll")) : null;
            return Run(args);
        }

        [MethodImpl(MethodImplOptions.NoInlining)]
        static int Run(string[] args)
        {
            // everything that waits must come back to this thread, from the very first line
            SynchronizationContext.SetSynchronizationContext(new System.Windows.Threading.DispatcherSynchronizationContext());
            WindowsFormsSynchronizationContext.AutoInstall = false;
            var app = new System.Windows.Application { ShutdownMode = System.Windows.ShutdownMode.OnExplicitShutdown };
            if (args.Length > 1 && args[0] == "--picture") return Collection.Picture(args);
            using (var only = new Mutex(true, "Namde.OneBall", out bool first))
            {
                // opening it again is how people look for something they have hidden
                using (var knock = new EventWaitHandle(false, EventResetMode.AutoReset, "Namde.Knock"))
                {
                    if (!first)
                    {
                        knock.Set();
                        return 0;
                    }
                    Settings.Load();
                    using (var desk = new Desk(app))
                    {
                        var door = ThreadPool.RegisterWaitForSingleObject(knock, (_, __) => app.Dispatcher.BeginInvoke(new Action(desk.Return)), null, -1, false);
                        app.Run();
                        door.Unregister(null);
                    }
                }
                GC.KeepAlive(only);
            }
            return 0;
        }
    }

    /// <summary>Holds the widgets, the wallpaper and the menu together.</summary>
    internal sealed class Desk : IDisposable
    {
        const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
        readonly System.Windows.Application app;
        readonly System.Windows.Threading.DispatcherTimer lost = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromSeconds(3) };
        readonly Dictionary<string, Widget> placed = new Dictionary<string, Widget>();
        Stamp stamp;
        readonly Wallpaper wallpaper;
        readonly NotifyIcon tray;
        readonly ContextMenuStrip menu;
        readonly Feed feed;

        public Desk(System.Windows.Application app)
        {
            this.app = app;
            menu = BuildMenu();
            // if Explorer restarts it takes the widgets with it, so put them out again
            lost.Tick += (_, __) =>
            {
                lost.Stop();
                foreach (var w in Collection.All) if (Wanted(w.Id)) PutOut(w.Id);
            };
            wallpaper = new Wallpaper();
            wallpaper.Failed += why =>
            {
                Settings.Set("wallpaper", false);
                tray.ShowBalloonTip(8000, "The live wallpaper could not start", why, ToolTipIcon.Warning);
            };
            tray = new NotifyIcon { Icon = new Icon(Res.Open("namde.ico"), SystemInformation.SmallIconSize), Text = "Namde", ContextMenuStrip = menu, Visible = true };
            tray.MouseClick += (_, e) =>
            {
                if (e.Button == MouseButtons.Left) menu.Show(Cursor.Position);
            };
            feed = new Feed(s =>
            {
                stamp = s;
                if (placed.TryGetValue("ball", out var b)) ((BallFace)b.Content).Stamp = s;
            });
            foreach (var w in Collection.All) if (Wanted(w.Id)) PutOut(w.Id);
            if (!Settings.Get("met", false))
            {
                tray.ShowBalloonTip(9000, "There are eight more", "Right-click any of them for the rest of the set, or to change their size. Give the globe a shake.", ToolTipIcon.None);
                Settings.Set("met", true);
            }
            // nobody's wallpaper is covered unless they ask for it
            if (Settings.Get("wallpaper", false)) wallpaper.Start();
            // the exe may have been moved since it was asked to start with Windows
            if (StartsWithWindows) StartsWithWindows = true;
        }

        /// <summary>Out of the box: the mended ball, the smash and the globe. The rest wait in the menu.</summary>
        static bool Wanted(string id) => Settings.Get(id, id == "mended" || id == "smash" || id == "globe");

        void PutOut(string id)
        {
            if (placed.ContainsKey(id)) return;
            int slot = Array.FindIndex(Collection.All, x => x.Id == id);
            var face = Collection.All[slot].Make();
            if (face is BallFace b && stamp.Big != null) b.Stamp = stamp;
            var w = new Widget(id, face, slot);
            w.MenuAsked += () => menu.Show(Cursor.Position);
            w.ExplorerRestarted += () => wallpaper.Reattach();
            w.Closed += (_, __) =>
            {
                if (!placed.Remove(id)) return; // we put it away ourselves
                lost.Stop();
                lost.Start();
            };
            placed[id] = w;
            w.Show();
        }

        void PutAway(string id)
        {
            if (!placed.TryGetValue(id, out var w)) return;
            placed.Remove(id);
            w.Close();
        }

        /// <summary>Opened a second time: if everything had been put away, bring one back.</summary>
        public void Return()
        {
            if (placed.Count > 0) return;
            Settings.Set("mended", true);
            PutOut("mended");
        }

        static bool StartsWithWindows
        {
            get
            {
                using (var k = Registry.CurrentUser.OpenSubKey(RunKey)) return k?.GetValue("Namde") != null;
            }
            set
            {
                using (var k = Registry.CurrentUser.CreateSubKey(RunKey))
                {
                    if (value) k.SetValue("Namde", "\"" + Assembly.GetExecutingAssembly().Location + "\"");
                    else k.DeleteValue("Namde", false);
                }
            }
        }

        ContextMenuStrip BuildMenu()
        {
            var m = new ContextMenuStrip { Renderer = new NightRenderer(), Font = new Font("Segoe UI", 9.5f), ForeColor = Color.FromArgb(236, 231, 223), ShowCheckMargin = true, ShowImageMargin = false };
            ToolStripMenuItem Item(string text, Action act)
            {
                var i = new ToolStripMenuItem(text) { ForeColor = m.ForeColor, Padding = new Padding(0, 4, 0, 4) };
                i.Click += (_, __) => act();
                return i;
            }
            var each = Collection.All.Select(w => Item(w.Name, () =>
            {
                bool on = !placed.ContainsKey(w.Id);
                if (on) PutOut(w.Id); else PutAway(w.Id);
                Settings.Set(w.Id, on);
            })).ToArray();
            var live = Item("Stadium wallpaper", () =>
            {
                if (wallpaper.Running) wallpaper.Stop(); else wallpaper.Start();
                Settings.Set("wallpaper", wallpaper.Running);
            });
            var boot = Item("Start with Windows", () => StartsWithWindows = !StartsWithWindows);
            var size = Item("Size", () => { });
            foreach (var (name, px) in new[] { ("Small", 150d), ("Medium", 210d), ("Large", 290d) })
            {
                var s = Item(name, () =>
                {
                    Settings.Set("size", px);
                    foreach (var w in placed.Values) w.Refit();
                });
                s.Tag = px;
                size.DropDownItems.Add(s);
            }
            ((ToolStripDropDownMenu)size.DropDown).Renderer = m.Renderer;
            m.Items.AddRange(each);
            m.Items.AddRange(new ToolStripItem[] { new ToolStripSeparator(), size, live, boot, new ToolStripSeparator(), Item("Quit", () => app.Shutdown()) });
            m.Opening += (_, __) =>
            {
                for (int i = 0; i < each.Length; i++) each[i].Checked = placed.ContainsKey(Collection.All[i].Id);
                live.Checked = wallpaper.Running;
                boot.Checked = StartsWithWindows;
                foreach (ToolStripMenuItem s in size.DropDownItems) s.Checked = (double)s.Tag == Widget.Size;
            };
            return m;
        }

        public void Dispose()
        {
            lost.Stop();
            feed.Dispose();
            wallpaper.Stop();
            tray.Visible = false;
            tray.Dispose();
            menu.Dispose();
        }
    }

    internal sealed class NightRenderer : ToolStripProfessionalRenderer
    {
        sealed class Colours : ProfessionalColorTable
        {
            static readonly Color Back = Color.FromArgb(22, 20, 19), Over = Color.FromArgb(92, 10, 22), Line = Color.FromArgb(58, 54, 50);
            public override Color ToolStripDropDownBackground => Back;
            public override Color ImageMarginGradientBegin => Back;
            public override Color ImageMarginGradientMiddle => Back;
            public override Color ImageMarginGradientEnd => Back;
            public override Color MenuBorder => Line;
            public override Color MenuItemBorder => Over;
            public override Color MenuItemSelected => Over;
            public override Color SeparatorDark => Line;
            public override Color SeparatorLight => Back;
        }
        static readonly Color Gold = Color.FromArgb(211, 168, 96);
        public NightRenderer() : base(new Colours()) { RoundedEdges = false; }
        protected override void OnRenderItemCheck(ToolStripItemImageRenderEventArgs e)
        {
            var r = e.ImageRectangle;
            int d = Math.Max(6, r.Height / 3);
            e.Graphics.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
            using (var b = new SolidBrush(Gold)) e.Graphics.FillEllipse(b, r.X + (r.Width - d) / 2, r.Y + (r.Height - d) / 2, d, d);
        }
        protected override void OnRenderArrow(ToolStripArrowRenderEventArgs e)
        {
            e.ArrowColor = Gold;
            base.OnRenderArrow(e);
        }
    }
}
