"use client";

import { useRef, useState } from "react";
import styles from "./HallOfLegends.module.css";

// RCB career figures are approximate, well-known totals and worth a final
// verify before any public launch. Quotes are fan-site taglines that capture
// each player's identity, not verbatim citations.
interface Legend {
  name: string;
  jersey: string;
  years: string;
  border: "gold" | "red";
  nickname: string;
  quote: string;
  stats: { label: string; value: string }[];
}

const GOLD = "#C8102E";
const RED = "#C8102E";
const INK = "#0C0A09";
const CREAM = "#F5F0E8";

// Same dusty paper texture used on the Honours and Squad pages.
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

const LEGENDS: Legend[] = [
  {
    name: "Virat Kohli",
    jersey: "18",
    years: "2008 to 2026",
    border: "gold",
    nickname: "King Kohli",
    quote: "Red and gold runs in my veins.",
    stats: [
      { label: "Runs", value: "8,000+" },
      { label: "Fifties", value: "55" },
      { label: "Centuries", value: "7" },
    ],
  },
  {
    name: "AB de Villiers",
    jersey: "17",
    years: "2011 to 2021",
    border: "gold",
    nickname: "Mr. 360",
    quote: "There are no limits, only angles.",
    stats: [
      { label: "Runs", value: "4,500+" },
      { label: "Strike Rate", value: "158" },
      { label: "Sixes", value: "200+" },
    ],
  },
  {
    name: "Chris Gayle",
    jersey: "333",
    years: "2011 to 2017",
    border: "gold",
    nickname: "Universe Boss",
    quote: "Too many sixes is never enough.",
    stats: [
      { label: "Runs", value: "3,200+" },
      { label: "Sixes", value: "239" },
      { label: "Highest", value: "175*" },
    ],
  },
  {
    name: "Yuzvendra Chahal",
    jersey: "3",
    years: "2014 to 2021",
    border: "red",
    nickname: "The Magician",
    quote: "The flight is the trap.",
    stats: [
      { label: "Wickets", value: "139" },
      { label: "Best", value: "4/25" },
      { label: "Matches", value: "113" },
    ],
  },
  {
    name: "Glenn Maxwell",
    jersey: "32",
    years: "2021 to 2023",
    border: "red",
    nickname: "The Big Show",
    quote: "Reverse, ramp, repeat.",
    stats: [
      { label: "Runs", value: "1,000+" },
      { label: "Strike Rate", value: "167" },
      { label: "Sixes", value: "70+" },
    ],
  },
];

function LegendCard({ legend }: { legend: Legend }) {
  const accent = legend.border === "gold" ? GOLD : RED;
  const faceStyle: React.CSSProperties = {
    // Warm archival paper — an aged photographic print mount, not clinical
    // white. Ties the card to the warm-ink / warm-paper token system so it
    // reads warm against the dark page instead of a cold, glowing rectangle.
    background: "radial-gradient(130% 100% at 50% 0%, #F2EBDD 0%, #E4D8C4 100%)",
    border: "1px solid rgba(70,50,35,0.18)",
    // Soft, warm-toned drop shadow to sink it into the dark page.
    boxShadow: "0 22px 44px -24px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.5)",
  };

  return (
    <div className={styles.scene}>
      {/* tabIndex makes the flip reachable by keyboard, not just hover */}
      <div className={styles.card} tabIndex={0} aria-label={`${legend.name}, RCB`}>
        {/* FRONT */}
        <div className={styles.face} style={faceStyle}>
          {/* jersey number watermark */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 flex select-none items-center justify-center font-playfair font-black leading-none"
            style={{
              fontSize: "12rem",
              color: accent,
              opacity: 0.1,
            }}
          >
            {legend.jersey}
          </span>

          <div className="relative mt-auto flex flex-col gap-2" style={{ padding: "1.9rem" }}>
            <span
              className="font-inter uppercase"
              style={{ fontSize: "0.65rem", letterSpacing: "0.2em", color: accent, opacity: 0.85 }}
            >
              No. {legend.jersey}
            </span>
            <h3 className="font-playfair text-2xl font-normal leading-tight" style={{ color: "#0C0A09" }}>
              {legend.name}
            </h3>
            <span className="font-inter" style={{ fontSize: "0.65rem", letterSpacing: "0.1em", color: "rgba(58,42,28,0.5)" }}>
              Hover or focus for career stats
            </span>
          </div>
        </div>

        {/* BACK */}
        <div className={`${styles.face} ${styles.back}`} style={faceStyle}>
          <div className="flex h-full flex-col" style={{ padding: "1.9rem" }}>
            <div className="flex items-baseline justify-between">
              <span
                className="font-playfair text-xl font-normal"
                style={{ color: accent }}
              >
                {legend.nickname}
              </span>
              <span className="font-inter uppercase" style={{ fontSize: "0.65rem", letterSpacing: "0.2em", color: "rgba(58,42,28,0.55)" }}>
                {legend.years}
              </span>
            </div>

            <div className="mt-6 flex flex-col divide-y" style={{ borderColor: "rgba(70,50,35,0.14)" }}>
              {legend.stats.map((s) => (
                <div
                  key={s.label}
                  className="flex items-baseline justify-between py-2.5"
                  style={{ borderColor: "rgba(70,50,35,0.14)" }}
                >
                  <span className="font-inter uppercase" style={{ fontSize: "0.65rem", letterSpacing: "0.2em", color: "rgba(58,42,28,0.55)" }}>
                    {s.label}
                  </span>
                  <span className="font-playfair text-2xl font-normal" style={{ color: "#0C0A09" }}>
                    {s.value}
                  </span>
                </div>
              ))}
            </div>

            <p className="mt-auto border-l-2 pl-4 font-playfair italic leading-snug"
              style={{ borderColor: accent, fontSize: "0.875rem", lineHeight: 1.75, color: "rgba(38,26,16,0.82)" }}
            >
              {legend.quote}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HallOfLegends() {
  const rowRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ down: false, startX: 0, scrollLeft: 0 });
  const [dragging, setDragging] = useState(false);

  const onDown = (e: React.MouseEvent) => {
    const el = rowRef.current;
    if (!el) return;
    drag.current = {
      down: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
    };
    setDragging(true);
  };

  const onMove = (e: React.MouseEvent) => {
    const el = rowRef.current;
    if (!el || !drag.current.down) return;
    e.preventDefault();
    const x = e.pageX - el.offsetLeft;
    el.scrollLeft = drag.current.scrollLeft - (x - drag.current.startX);
  };

  const endDrag = () => {
    if (!drag.current.down) return;
    drag.current.down = false;
    setDragging(false);
  };

  const label: React.CSSProperties = {
    fontFamily: "var(--font-mono), Consolas, monospace",
    fontSize: "0.62rem",
    letterSpacing: "0.24em",
    textTransform: "uppercase",
  };

  return (
    <section
      className="relative w-full overflow-hidden"
      style={{ backgroundColor: INK, color: CREAM }}
      aria-label="Hall of Legends"
    >
      {/* film grain — screen blend so it reads on a dark page */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: GRAIN, backgroundSize: "140px 140px", opacity: 0.05, mixBlendMode: "screen" }}
      />

      <div
        className="relative mx-auto max-w-site px-6 md:px-10"
        style={{ paddingTop: "min(12vh, 120px)", paddingBottom: "min(6vh, 60px)" }}
      >
        {/* masthead kicker */}
        <div className="flex items-center gap-4">
          <span style={{ ...label, color: "#C8102E" }}>CH.05 · The Immortals</span>
          <span style={{ flex: 1, height: 1, background: "rgba(245,240,232,0.2)" }} />
          <span style={{ ...label, color: "rgba(245,240,232,0.45)" }}>Est. 2008 · Bengaluru</span>
        </div>

        <h2
          className="mt-10 font-playfair font-black"
          style={{ fontSize: "clamp(2.8rem, 8vw, 6rem)", lineHeight: 0.95, letterSpacing: "-0.02em", color: CREAM }}
        >
          Legends of the <span style={{ fontStyle: "italic", color: RED }}>Den</span>.
        </h2>
        <p className="mt-6 max-w-[52ch] font-inter" style={{ fontSize: "0.95rem", lineHeight: 1.6, color: "rgba(245,240,232,0.6)" }}>
          The names that lit up the Chinnaswamy. Drag through the gallery, then
          hover a card to turn it over.
        </p>
      </div>

      {/* Drag-scrollable, scrollbar-free row */}
      <div
        ref={rowRef}
        className={`${styles.row} ${dragging ? styles.dragging : ""} px-6 md:px-10`}
        onMouseDown={onDown}
        onMouseMove={onMove}
        onMouseUp={endDrag}
        onMouseLeave={endDrag}
      >
        {LEGENDS.map((legend) => (
          <LegendCard key={legend.name} legend={legend} />
        ))}
        {/* trailing spacer so the last card can scroll clear of the edge */}
        <div aria-hidden className="w-2 flex-none" />
      </div>
    </section>
  );
}
