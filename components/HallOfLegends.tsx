"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "./HallOfLegends.module.css";

gsap.registerPlugin(ScrollTrigger);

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
// Page stock. A shade lighter than the card faces (#F2EBDD -> #E4D8C4) so the
// panels sit fractionally warmer than the page behind them; the 3px ink edge
// does the real separating, exactly as it does on a printed page.
const PAPER = "#F7F1E6";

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
  {
    name: "Dinesh Karthik",
    jersey: "1",
    years: "2022 to 2024",
    border: "red",
    nickname: "The Saviour",
    quote: "The game is won in the last over.",
    stats: [
      { label: "Matches", value: "60" },
      { label: "Runs", value: "937" },
      { label: "Fifties", value: "3" },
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
            className="impact pointer-events-none absolute inset-0 flex select-none items-center justify-center"
            style={{
              fontSize: "13rem",
              color: accent,
              opacity: 0.12,
            }}
          >
            {legend.jersey}
          </span>

          <div className="relative mt-auto flex flex-col gap-2" style={{ padding: "1.9rem" }}>
            <span
              className="font-inter uppercase"
              style={{ fontSize: "0.65rem", letterSpacing: "var(--ls-label)", color: accent, opacity: 0.85 }}
            >
              No. {legend.jersey}
            </span>
            <h3 className="impact text-3xl" style={{ color: "#0C0A09" }}>
              {legend.name}
            </h3>
            {/* was 0.5 alpha, which measured 2.86:1 on the card stock and
                failed AA for text this small */}
            <span className="font-inter" style={{ fontSize: "0.65rem", letterSpacing: "var(--ls-tight)", color: "rgba(58,42,28,0.82)" }}>
              Hover or focus for career stats
            </span>
          </div>
        </div>

        {/* BACK */}
        <div className={`${styles.face} ${styles.back}`} style={faceStyle}>
          <div className="flex h-full flex-col" style={{ padding: "1.9rem" }}>
            <div className="flex items-baseline justify-between">
              <span className="impact text-2xl" style={{ color: accent }}>
                {legend.nickname}
              </span>
              <span className="font-inter uppercase" style={{ fontSize: "0.65rem", letterSpacing: "var(--ls-label)", color: "var(--paper-ink-2)" }}>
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
                  <span className="font-inter uppercase" style={{ fontSize: "0.65rem", letterSpacing: "var(--ls-label)", color: "var(--paper-ink-2)" }}>
                    {s.label}
                  </span>
                  <span className="impact text-2xl" style={{ color: "#0C0A09" }}>
                    {s.value}
                  </span>
                </div>
              ))}
            </div>

            <p className="mt-auto border-l-2 pl-4 font-inter italic leading-snug"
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
  const sectionRef = useRef<HTMLElement>(null);
  const drag = useRef({ down: false, startX: 0, scrollLeft: 0 });
  const [dragging, setDragging] = useState(false);
  const [panned, setPanned] = useState(false);

  // Pin the spread and read it sideways.
  //
  // This is the one section that does not scroll like the rest of the page,
  // and that is the entire point: a manga spread is read across, not down.
  // Vertical scroll is converted into horizontal travel while the section
  // holds the viewport, so the gallery behaves differently rather than
  // merely looking different.
  //
  // Falls back to the existing drag-scroll on narrow viewports (pinning
  // costs a full screen of height, which phones cannot spare) and under
  // reduced motion (scroll hijacking is exactly what that setting asks us
  // not to do).
  // Decide first, in its own pass. Pinning freezes the section's measured
  // height into an inline style, so the compressed padding has to be on the
  // page before the trigger is built or GSAP captures the uncompressed
  // layout and pins a section taller than the viewport.
  useEffect(() => {
    const allowed =
      window.matchMedia("(min-width: 1024px)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPanned(allowed);
  }, []);

  useEffect(() => {
    if (!panned) return;
    const section = sectionRef.current;
    const row = rowRef.current;
    if (!section || !row) return;

    const ctx = gsap.context(() => {
      const distance = () => Math.max(0, row.scrollWidth - window.innerWidth);
      gsap.to(row, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          // Scroll length equals the horizontal travel, so the pan finishes
          // exactly as the pin releases.
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });
    }, section);

    return () => ctx.revert();
  }, [panned]);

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
    letterSpacing: "var(--ls-label)",
    textTransform: "uppercase",
  };

  return (
    // The manga page. Everything either side of it is dark, so this is the
    // one spread that reads as ink on paper rather than light on black.
    // data-theme="light" is an existing hook: EmberCanvas watches for it and
    // suppresses the cursor sparks, which are a dark-only effect.
    <section
      ref={sectionRef}
      className="relative w-full"
      style={{ backgroundColor: PAPER, color: INK }}
      data-theme="light"
      aria-label="Hall of Legends"
    >
      {/* Paper grain. multiply, not screen: screen lightens, which is
          invisible on stock this pale. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: GRAIN, backgroundSize: "140px 140px", opacity: 0.16, mixBlendMode: "multiply" }}
      />

      {/* Heavy screentone bleeding off the top edge, the way an inker lays
          tone into the margin of a page. */}
      <div
        aria-hidden
        className="tone tone-coarse pointer-events-none absolute inset-x-0 top-0 h-56"
        style={{
          color: "rgba(12,10,9,0.5)",
          WebkitMaskImage: "linear-gradient(to bottom, #000, transparent)",
          maskImage: "linear-gradient(to bottom, #000, transparent)",
        }}
      />

      {/* A pinned section has to fit the viewport exactly, so the header
          gives up its generous padding while the gallery holds the screen. */}
      <div
        className="relative mx-auto max-w-site px-6 md:px-10"
        style={
          panned
            ? { paddingTop: "min(7vh, 64px)", paddingBottom: "min(3vh, 28px)" }
            : { paddingTop: "min(12vh, 120px)", paddingBottom: "min(6vh, 60px)" }
        }
      >
        {/* masthead rule */}
        <div className="flex items-center gap-4">
          <span style={{ flex: 1, height: 2, background: "rgba(12,10,9,0.38)" }} />
          <span style={{ ...label, color: "rgba(12,10,9,0.72)" }}>Est. 2008 · Bengaluru</span>
        </div>

        {/* Ink on paper with a single crimson offset: the two-plate look of a
            slightly misregistered print. A paper-coloured offset was tried
            first and ghosted the word, because the gap it opened read as a
            second blurred copy rather than a second plate. */}
        <h2
          className="impact mt-10"
          style={{
            fontSize: "var(--fs-display)",
            color: INK,
            textShadow: `5px 5px 0 ${RED}`,
          }}
        >
          Legends of the{" "}
          <span style={{ color: RED, textShadow: `5px 5px 0 ${INK}` }}>Den</span>.
        </h2>
        <p className="mt-6 max-w-[52ch] font-inter" style={{ fontSize: "0.95rem", lineHeight: 1.6, color: "rgba(12,10,9,0.66)" }}>
          {panned
            ? "The names that lit up the Chinnaswamy. Keep scrolling to read across, then hover a card to turn it over."
            : "The names that lit up the Chinnaswamy. Drag through the gallery, then hover a card to turn it over."}
        </p>
      </div>

      {/* When pinned, GSAP owns the horizontal position, so the native
          overflow scroll and the drag handlers have to stand down or the
          two fight over the same axis. */}
      <div
        ref={rowRef}
        className={`${styles.row} ${dragging ? styles.dragging : ""} ${
          panned ? styles.panned : ""
        } px-6 md:px-10`}
        onMouseDown={panned ? undefined : onDown}
        onMouseMove={panned ? undefined : onMove}
        onMouseUp={panned ? undefined : endDrag}
        onMouseLeave={panned ? undefined : endDrag}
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
