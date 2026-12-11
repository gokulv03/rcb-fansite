using System;
using System.Collections.Generic;
using System.Net;
using System.Web.Script.Serialization;
using System.Windows.Threading;

namespace Namde
{
    /// <summary>What the ball has stamped on it.</summary>
    internal struct Stamp : IEquatable<Stamp>
    {
        public string Big, Small;
        public bool Lit;
        public bool Equals(Stamp o) => Big == o.Big && Small == o.Small && Lit == o.Lit;
    }

    internal struct Match
    {
        public string Opponent;
        public DateTime Start;
        public bool Live;
    }

    /// <summary>
    /// Decides the stamp: the day count for most of the year, and the next
    /// match once one is less than a week away.
    /// </summary>
    internal sealed class Feed : IDisposable
    {
        /// <summary>Set this to the fan site's address once it is online, for example
        /// https://example.com. Left empty, the app never touches the network.</summary>
        const string Site = "";

        static readonly DateTime CupHome = new DateTime(2025, 6, 3);
        /// <summary>The 2027 final is due about then. After it, "champions" is no longer ours to assume.</summary>
        static readonly DateTime TitleSafeUntil = new DateTime(2027, 5, 20);

        readonly DispatcherTimer tick = new DispatcherTimer { Interval = TimeSpan.FromSeconds(20) };
        readonly Action<Stamp> show;
        readonly string site;
        DateTime asked = DateTime.MinValue;
        Match? next;

        public Feed(Action<Stamp> show)
        {
            this.show = show;
            site = Settings.Get("site", Site).TrimEnd('/');
            tick.Tick += (_, __) => Refresh();
            tick.Start();
            Refresh();
        }

        void Refresh()
        {
            show(Decide(DateTime.Now, next));
            if (site == "" || DateTime.Now - asked < TimeSpan.FromMinutes(15)) return;
            asked = DateTime.Now;
            Ask();
        }

        async void Ask()
        {
            try
            {
                ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
                using (var web = new WebClient { Encoding = System.Text.Encoding.UTF8 })
                {
                    next = Read(await web.DownloadStringTaskAsync(site + "/api/matches"));
                    show(Decide(DateTime.Now, next));
                }
            }
            catch (Exception e) when (e is WebException || e is ArgumentException || e is InvalidOperationException || e is UriFormatException)
            {
                // offline, or not an answer we understand: keep what we have
            }
        }

        public static Match? Read(string json)
        {
            var d = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(json);
            if (d == null || !d.TryGetValue("next", out var n) || !(n is Dictionary<string, object> m)) return null;
            if (!m.TryGetValue("kickoff", out var k) || !m.TryGetValue("oppShort", out var o)) return null;
            return new Match
            {
                Opponent = Convert.ToString(o),
                Start = DateTimeOffset.FromUnixTimeMilliseconds(Convert.ToInt64(k)).LocalDateTime,
                Live = m.TryGetValue("live", out var l) && l is bool b && b,
            };
        }

        public static Stamp Decide(DateTime now, Match? next)
        {
            if (next is Match m)
            {
                var left = m.Start - now;
                // a match lasts about four hours; after that the count comes back
                if (left.TotalHours > -4.5 && left.TotalDays < 7)
                {
                    int days = (m.Start.Date - now.Date).Days;
                    if (m.Live || left <= TimeSpan.Zero) return new Stamp { Big = "Live", Small = "RCB v " + m.Opponent, Lit = true };
                    if (days == 0)
                        return left.TotalMinutes < 60
                            ? new Stamp { Big = Math.Max(1, (int)Math.Ceiling(left.TotalMinutes)).ToString(), Small = "minutes to " + m.Opponent, Lit = true }
                            : new Stamp { Big = m.Start.ToString("h:mm"), Small = "today v " + m.Opponent, Lit = true };
                    return new Stamp { Big = days.ToString(), Small = (days == 1 ? "day to " : "days to ") + m.Opponent };
                }
            }
            return new Stamp
            {
                Big = (now.Date - CupHome).Days.ToString(),
                Small = now < TitleSafeUntil ? "days as champions" : "days since the cup",
            };
        }

        public void Dispose() => tick.Stop();
    }
}
