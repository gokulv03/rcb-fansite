"use client";

const INK = "#0C0A09";
const CREAM = "#F5F0E8";
const RED = "#C8102E";

type Role = "Batter" | "All-rounder" | "Wicketkeeper" | "Bowler";

interface Player {
  name: string;
  role: Role;
  captain?: boolean;
}

// RCB squad for IPL 2026 (post mini-auction, Dec 2025). Core roster.
const SQUAD: Player[] = [
  { name: "Rajat Patidar", role: "Batter", captain: true },
  { name: "Virat Kohli", role: "Batter" },
  { name: "Phil Salt", role: "Wicketkeeper" },
  { name: "Devdutt Padikkal", role: "Batter" },
  { name: "Tim David", role: "Batter" },
  { name: "Krunal Pandya", role: "All-rounder" },
  { name: "Romario Shepherd", role: "All-rounder" },
  { name: "Venkatesh Iyer", role: "All-rounder" },
  { name: "Jacob Bethell", role: "All-rounder" },
  { name: "Jitesh Sharma", role: "Wicketkeeper" },
  { name: "Josh Hazlewood", role: "Bowler" },
  { name: "Bhuvneshwar Kumar", role: "Bowler" },
  { name: "Yash Dayal", role: "Bowler" },
  { name: "Suyash Sharma", role: "Bowler" },
];

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

const label: React.CSSProperties = {
  fontFamily: "var(--font-mono), Consolas, monospace",
  fontSize: "0.62rem",
  letterSpacing: "0.24em",
  textTransform: "uppercase",
};

function Row({ player, index }: { player: Player; index: number }) {
  return (
    <div
      className="sqs-row flex items-baseline gap-4 py-4"
      style={{ borderBottom: "1px solid rgba(245,240,232,0.14)" }}
    >
      <span
        style={{
          fontFamily: "var(--font-display), sans-serif",
          fontSize: "0.95rem",
          color: "rgba(245,240,232,0.35)",
          minWidth: "2ch",
          letterSpacing: "0.04em",
        }}
      >
        {String(index).padStart(2, "0")}
      </span>
      <span
        className="font-playfair"
        style={{ fontSize: "clamp(1.15rem, 2.4vw, 1.6rem)", color: CREAM, lineHeight: 1.1, flex: 1 }}
      >
        {player.name}
      </span>
      <span style={{ ...label, color: "rgba(245,240,232,0.5)", whiteSpace: "nowrap", textAlign: "right" }}>
        {player.captain && <span style={{ color: RED }}>Captain · </span>}
        {player.role}
      </span>
    </div>
  );
}

export default function SquadGrid() {
  const half = Math.ceil(SQUAD.length / 2);
  const columns = [SQUAD.slice(0, half), SQUAD.slice(half)];

  return (
    <section
      aria-label="Current Squad"
      className="relative w-full overflow-hidden"
      style={{ backgroundColor: INK, color: CREAM }}
    >
      {/* film grain — screen blend so it reads on a dark page */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: GRAIN, backgroundSize: "140px 140px", opacity: 0.05, mixBlendMode: "screen" }}
      />

      <div
        className="relative mx-auto max-w-site px-6 md:px-10"
        style={{ paddingTop: "min(12vh, 120px)", paddingBottom: "min(12vh, 120px)" }}
      >
        {/* Masthead kicker */}
        <div className="flex items-center gap-4">
          <span style={{ ...label, color: "#C8102E" }}>CH.06 · The Team Sheet</span>
          <span style={{ flex: 1, height: 1, background: "rgba(245,240,232,0.2)" }} />
          <span style={{ ...label, color: "rgba(245,240,232,0.45)" }}>IPL 2026</span>
        </div>

        {/* Headline + standfirst */}
        <div className="mt-10 flex flex-wrap items-end justify-between gap-6">
          <h2
            className="font-playfair font-black"
            style={{ fontSize: "clamp(2.8rem, 8vw, 6rem)", lineHeight: 0.95, letterSpacing: "-0.02em", color: CREAM }}
          >
            The Team <span style={{ fontStyle: "italic", color: RED }}>Sheet</span>.
          </h2>
          <p
            className="font-inter"
            style={{ fontSize: "0.95rem", lineHeight: 1.6, color: "rgba(245,240,232,0.6)", maxWidth: "34ch" }}
          >
            Fourteen names carrying red and gold into battle, the squad chasing
            a third star.
          </p>
        </div>

        {/* Team-sheet index */}
        <div className="mt-14 flex flex-col gap-x-16 sm:flex-row">
          {columns.map((col, c) => (
            <div key={c} className="flex-1">
              {col.map((p, i) => (
                <Row key={p.name} player={p} index={c * half + i + 1} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
