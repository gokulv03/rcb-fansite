"use client";

import { useEffect, useMemo, useState } from "react";

// Palette-only experiment: no gold in this section. One vivid red carries
// every accent that used to be gold, matching the red already used for
// "plotted" and the champion years elsewhere on the site.
const RED = "#C8102E";
const CREAM = "#F5F0E8";

const DAY = 86_400_000;
const HOUR = 3_600_000;

interface Team {
  short: string;
  name: string;
  color: string;
}

const OPPONENTS: Record<string, Team> = {
  CSK: { short: "CSK", name: "Chennai Super Kings", color: "#F9CD05" },
  MI: { short: "MI", name: "Mumbai Indians", color: "#5A9BD5" },
  KKR: { short: "KKR", name: "Kolkata Knight Riders", color: "#8E6FBF" },
  SRH: { short: "SRH", name: "Sunrisers Hyderabad", color: "#F26522" },
  GT: { short: "GT", name: "Gujarat Titans", color: "#6EC6E6" },
  RR: { short: "RR", name: "Rajasthan Royals", color: "#EA5A9C" },
  DC: { short: "DC", name: "Delhi Capitals", color: "#2561AE" },
  PBKS: { short: "PBKS", name: "Punjab Kings", color: "#D71920" },
  LSG: { short: "LSG", name: "Lucknow Super Giants", color: "#0AA5DE" },
};

const NEUTRAL_COLORS = ["#5A9BD5", "#F26522", "#8E6FBF", "#6EC6E6", "#EA5A9C", "#67C587"];

// Resolve a team short code coming from the live feed into a coloured crest.
function teamFromShort(short: string): Team {
  const known = OPPONENTS[(short ?? "").toUpperCase()];
  if (known) return known;
  let h = 0;
  for (const c of short ?? "") h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { short: short || "TBD", name: short || "TBD", color: NEUTRAL_COLORS[h % NEUTRAL_COLORS.length] };
}

interface Fixture {
  id: number;
  opp: Team;
  venue: string;
  home: boolean;
  kickoff: number; // timestamp
  tournament: string;
}

interface Result {
  id: number;
  opp: Team;
  venue: string;
  rcbScore: string;
  oppScore: string;
  won: boolean;
  margin: string;
  date: number;
}

// Dates are generated relative to load so the countdown always reads as live
// in this demo. Swap this for a fixtures API when live data is wired up.
function buildSchedule(base: number) {
  const at = (days: number, hour: number) => {
    const d = new Date(base + days * DAY);
    d.setHours(hour, 30, 0, 0);
    return d.getTime();
  };

  const next: Fixture = {
    id: 1,
    opp: OPPONENTS.CSK,
    venue: "M. Chinnaswamy Stadium, Bengaluru",
    home: true,
    kickoff: at(3, 19),
    tournament: "IPL 2027 · Match 12",
  };

  const upcoming: Fixture[] = [
    next,
    {
      id: 2,
      opp: OPPONENTS.MI,
      venue: "Wankhede Stadium, Mumbai",
      home: false,
      kickoff: at(7, 15),
      tournament: "IPL 2027 · Match 18",
    },
    {
      id: 3,
      opp: OPPONENTS.KKR,
      venue: "M. Chinnaswamy Stadium, Bengaluru",
      home: true,
      kickoff: at(11, 19),
      tournament: "IPL 2027 · Match 25",
    },
  ];

  const results: Result[] = [
    {
      id: 101,
      opp: OPPONENTS.SRH,
      venue: "Bengaluru",
      rcbScore: "214/5",
      oppScore: "198/9",
      won: true,
      margin: "won by 16 runs",
      date: base - 4 * DAY,
    },
    {
      id: 102,
      opp: OPPONENTS.GT,
      venue: "Ahmedabad",
      rcbScore: "187/6",
      oppScore: "190/4",
      won: false,
      margin: "lost by 6 wickets",
      date: base - 8 * DAY,
    },
    {
      id: 103,
      opp: OPPONENTS.RR,
      venue: "Bengaluru",
      rcbScore: "205/4",
      oppScore: "176/10",
      won: true,
      margin: "won by 29 runs",
      date: base - 12 * DAY,
    },
  ];

  return { next, upcoming, results };
}

interface Schedule {
  next: Fixture;
  upcoming: Fixture[];
  results: Result[];
}

interface LiveFixture {
  id: string;
  oppShort: string;
  home: boolean;
  venue: string;
  kickoff: number;
  tournament: string;
  live?: boolean;
}
interface LiveResult {
  id: string;
  oppShort: string;
  venue: string;
  rcbScore: string;
  oppScore: string;
  won: boolean;
  margin: string;
}
interface LivePayload {
  source: "live" | "fallback";
  next?: LiveFixture | null;
  upcoming?: LiveFixture[];
  results?: LiveResult[];
}

// Map the API's RCB feed into the component's display shape.
function mapLive(p: LivePayload): Schedule | null {
  const upcoming = (p.upcoming ?? []).map((f, i) => ({
    id: i + 1,
    opp: teamFromShort(f.oppShort),
    venue: f.venue,
    home: f.home,
    kickoff: f.kickoff,
    tournament: f.tournament,
  }));
  if (upcoming.length === 0) return null;
  const results = (p.results ?? []).map((r, i) => ({
    id: 100 + i,
    opp: teamFromShort(r.oppShort),
    venue: r.venue,
    rcbScore: r.rcbScore,
    oppScore: r.oppScore,
    won: r.won,
    margin: r.margin,
    date: 0,
  }));
  return { next: upcoming[0], upcoming, results };
}

function pad(n: number) {
  return String(Math.max(0, n)).padStart(2, "0");
}

// One unit of the countdown — bare numerals separated by hairlines, no boxes.
function CountdownUnit({
  value,
  label,
  first,
  last,
}: {
  value: number;
  label: string;
  first?: boolean;
  last?: boolean;
}) {
  return (
    <div
      style={{
        textAlign: "center",
        paddingLeft: first ? 0 : "clamp(16px, 3.2vw, 34px)",
        paddingRight: last ? 0 : "clamp(16px, 3.2vw, 34px)",
        borderRight: last ? "none" : "1px solid rgba(245,240,232,0.12)",
      }}
    >
      <div
        data-nums
        style={{
          fontFamily: "var(--font-display), sans-serif",
          fontSize: "var(--fs-title)",
          lineHeight: 1,
          color: CREAM,
        }}
      >
        {pad(value)}
      </div>
      <div
        style={{
          marginTop: 10,
          fontFamily: "var(--font-mono), Consolas, monospace",
          fontSize: "0.55rem",
          letterSpacing: "var(--ls-label)",
          textTransform: "uppercase",
          color: `${CREAM}8C`,
        }}
      >
        {label}
      </div>
    </div>
  );
}

export default function MatchCentre() {
  const [base, setBase] = useState<number | null>(null);
  const [now, setNow] = useState<number>(0);
  const [live, setLive] = useState<Schedule | null>(null);

  useEffect(() => {
    const b = Date.now();
    setBase(b);
    setNow(b);
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Try live cricket data; silently fall back to the demo schedule on any miss.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/matches")
      .then((r) => r.json())
      .then((p: LivePayload) => {
        if (cancelled || p.source !== "live") return;
        const mapped = mapLive(p);
        if (mapped) setLive(mapped);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const schedule = useMemo<Schedule | null>(
    () => live ?? (base == null ? null : buildSchedule(base)),
    [live, base]
  );

  const remaining = schedule ? schedule.next.kickoff - now : 0;
  const isLive = schedule ? remaining <= 0 && remaining > -4 * HOUR : false;
  const days = Math.floor(remaining / DAY);
  const hours = Math.floor((remaining % DAY) / HOUR);
  const mins = Math.floor((remaining % HOUR) / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);

  const fmtDate = (ts: number) =>
    new Date(ts).toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  const fmtTime = (ts: number) =>
    new Date(ts).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

  return (
    <>
      <style>{`
        @keyframes mc-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.35; }
        }
        .mc-live-dot {
          width: 8px; height: 8px; border-radius: 50%;
          background: ${RED};
          box-shadow: 0 0 10px ${RED};
          animation: mc-pulse 1.1s ease-in-out infinite;
        }
        .mc-row {
          display: flex; align-items: center; gap: 16px;
          padding: 15px 0;
          border-top: 1px solid rgba(245,240,232,0.1);
          transition: padding-left 0.25s ease;
        }
        .mc-row:hover { padding-left: 7px; }
        .mc-remind {
          display: inline-flex; align-items: center; gap: 9px;
          background: none; color: rgba(245,240,232,0.85);
          font-family: var(--font-mono), Consolas, monospace;
          font-size: 0.72rem; letter-spacing: 0.16em; text-transform: uppercase;
          padding: 12px 26px; border: 1px solid rgba(200,16,46,0.45); border-radius: 2px;
          cursor: pointer;
          transition: background 0.22s ease, color 0.22s ease, transform 0.2s ease;
        }
        .mc-remind:hover { background: ${RED}; color: #0C0A09; transform: translateY(-2px); }
      `}</style>

      <section
        style={{ backgroundColor: "#0C0A09" }}
        aria-label="Match Centre"
        className="relative w-full overflow-hidden"
      >
        <div
          className="relative mx-auto max-w-site px-6 md:px-10"
          style={{ paddingTop: "min(12vh, 120px)", paddingBottom: "min(12vh, 120px)" }}
        >
          {/* ── Heading ── */}
          <span
            className="mb-5 inline-block uppercase"
            style={{
              fontFamily: "var(--font-mono), Consolas, monospace",
              fontSize: "0.72rem",
              letterSpacing: "var(--ls-wide)",
              color: "var(--crimson-label)",
            }}
          >
            CH.01 · The Fixtures
          </span>
          <h2
            className="impact impact-edge-crimson text-[#F5F0E8]"
            style={{ fontSize: "var(--fs-display)" }}
          >
            What comes <span className="impact-accent" style={{ color: RED }}>next</span>.
          </h2>

          <div className="mt-14 grid gap-16 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-20">
            {/* ── Featured next match — typographic, no card ── */}
            <div>
              {/* meta strip */}
              <div className="flex items-center" style={{ gap: 14 }}>
                <span
                  style={{
                    fontFamily: "var(--font-mono), Consolas, monospace",
                    fontSize: "0.62rem",
                    letterSpacing: "var(--ls-label)",
                    textTransform: "uppercase",
                    color: "var(--crimson-label)",
                  }}
                >
                  {schedule?.next.tournament ?? "IPL 2027"}
                </span>
                <span style={{ flex: 1, height: 1, background: "rgba(245,240,232,0.12)" }} />
                {isLive ? (
                  <span className="flex items-center" style={{ gap: 7 }}>
                    <span className="mc-live-dot" />
                    <span
                      style={{
                        fontFamily: "var(--font-inter), system-ui, sans-serif",
                        fontSize: "0.6rem",
                        letterSpacing: "var(--ls-label)",
                        textTransform: "uppercase",
                        color: "var(--crimson-label)",
                      }}
                    >
                      Live Now
                    </span>
                  </span>
                ) : (
                  <span
                    style={{
                      fontFamily: "var(--font-inter), system-ui, sans-serif",
                      fontSize: "0.6rem",
                      letterSpacing: "var(--ls-label)",
                      textTransform: "uppercase",
                      color: `${CREAM}8C`,
                    }}
                  >
                    {schedule?.next.home ? "Home" : "Away"}
                  </span>
                )}
              </div>

              {/* matchup — pure type, no crests */}
              <h3
                className="impact"
                style={{
                  marginTop: "1.9rem",
                  fontSize: "var(--fs-headline)",
                  color: CREAM,
                }}
              >
                RCB{" "}
                <span
                  className="font-mono"
                  style={{
                    fontWeight: 400,
                    fontSize: "0.34em",
                    letterSpacing: "var(--ls-label)",
                    color: `${CREAM}8C`,
                  }}
                >
                  vs
                </span>{" "}
                {schedule?.next.opp.short ?? "CSK"}
              </h3>
              <p
                style={{
                  fontFamily: "var(--font-inter), system-ui, sans-serif",
                  fontSize: "0.85rem",
                  color: `${CREAM}BF`,
                  marginTop: "1.1rem",
                }}
                data-nums
              >
                {schedule ? `${fmtDate(schedule.next.kickoff)} · ${fmtTime(schedule.next.kickoff)}` : ""}
              </p>
              <p
                style={{
                  fontFamily: "var(--font-inter), system-ui, sans-serif",
                  fontSize: "0.74rem",
                  color: `${CREAM}8C`,
                  marginTop: 5,
                }}
              >
                {schedule?.next.venue ?? ""}
              </p>

              {/* countdown — bare numerals, hairline-separated */}
              <div className="mt-10 flex" data-nums>
                <CountdownUnit value={days} label="Days" first />
                <CountdownUnit value={hours} label="Hrs" />
                <CountdownUnit value={mins} label="Min" />
                <CountdownUnit value={secs} label="Sec" last />
              </div>

              <div className="mt-10">
                <button
                  className="mc-remind"
                  onClick={() => alert("Reminder set. We'll flag you before the first ball.")}
                >
                  Remind me
                </button>
              </div>
            </div>

            {/* ── Side column: upcoming + results, quiet ledgers ── */}
            <div className="flex flex-col" style={{ gap: 44 }}>
              <div>
                <h3
                  className="mb-4 uppercase"
                  style={{ fontFamily: "var(--font-mono), Consolas, monospace", fontSize: "0.62rem", letterSpacing: "var(--ls-label)", color: "var(--crimson-label)" }}
                >
                  Upcoming
                </h3>
                <div style={{ borderBottom: "1px solid rgba(245,240,232,0.1)" }}>
                  {(schedule?.upcoming ?? []).map((f) => (
                    <div key={f.id} className="mc-row">
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <p style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.86rem", fontWeight: 600, color: CREAM, margin: 0 }}>
                          <span style={{ color: `${CREAM}8C`, fontWeight: 400 }}>vs</span> {f.opp.name}
                        </p>
                        <p style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.64rem", letterSpacing: "var(--ls-tight)", color: `${CREAM}8C`, marginTop: 4 }}>
                          {f.home ? "Home" : "Away"} · {f.venue.split(",")[0]}
                        </p>
                      </div>
                      <div style={{ textAlign: "right", flexShrink: 0 }} data-nums>
                        <p style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.74rem", color: `${CREAM}BF`, margin: 0 }}>
                          {schedule ? fmtDate(f.kickoff) : ""}
                        </p>
                        <p style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.62rem", color: `${CREAM}8C`, marginTop: 3 }}>
                          {schedule ? fmtTime(f.kickoff) : ""}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3
                  className="mb-4 uppercase"
                  style={{ fontFamily: "var(--font-mono), Consolas, monospace", fontSize: "0.62rem", letterSpacing: "var(--ls-label)", color: "var(--crimson-label)" }}
                >
                  Results
                </h3>
                <div style={{ borderBottom: "1px solid rgba(245,240,232,0.1)" }}>
                  {(schedule?.results ?? []).map((r) => (
                    <div key={r.id} className="mc-row">
                      {/* W in cream, L in crimson — the only colour in the ledger */}
                      <span
                        style={{
                          width: 18,
                          flexShrink: 0,
                          fontFamily: "var(--font-mono), Consolas, monospace",
                          fontSize: "0.78rem",
                          fontWeight: 700,
                          color: r.won ? CREAM : "var(--crimson-label)",
                        }}
                      >
                        {r.won ? "W" : "L"}
                      </span>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <p style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.86rem", fontWeight: 600, color: CREAM, margin: 0 }}>
                          <span style={{ color: `${CREAM}8C`, fontWeight: 400 }}>vs</span> {r.opp.name}
                        </p>
                        <p style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.64rem", letterSpacing: "var(--ls-tight)", color: `${CREAM}8C`, marginTop: 4 }}>
                          {r.margin}
                        </p>
                      </div>
                      <div style={{ textAlign: "right", flexShrink: 0 }} data-nums>
                        <p style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.74rem", color: `${CREAM}BF`, margin: 0 }}>
                          {r.rcbScore}
                        </p>
                        <p style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.62rem", color: `${CREAM}8C`, marginTop: 3 }}>
                          {r.oppScore}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
