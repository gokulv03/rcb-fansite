"use client";

import { useState } from "react";
import { SEASONS, type Season } from "@/lib/seasons";

const CREAM = "#F5F0E8";
const CRIMSON = "#C8102E";

// Faint film grain — kept very low so the section reads clean and minimal.
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

// Only the seasons RCB came closest to the title: the three lost finals
// plus the two deepest playoff runs. Chronological order is preserved
// because SEASONS is already ordered.
const CLOSE_YEARS = [2009, 2011, 2016, 2021, 2022];
const CLOSE: Season[] = SEASONS.filter((s) => CLOSE_YEARS.includes(s.year));

const NODE = 84; // circle diameter (px) — connector maths derive from this

export default function TheWait() {
  const [year, setYear] = useState(2016); // default: the great what-if
  const selected = CLOSE.find((s) => s.year === year) ?? CLOSE[0];

  return (
    <section
      aria-label="The Wait"
      className="relative w-full overflow-hidden"
      style={{ backgroundColor: "#0C0A09" }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: GRAIN,
          backgroundSize: "140px 140px",
          opacity: 0.04,
          mixBlendMode: "screen",
        }}
      />

      <div
        className="relative mx-auto max-w-site px-6 md:px-10"
        style={{
          paddingTop: "min(13vh, 130px)",
          paddingBottom: "min(13vh, 130px)",
        }}
      >
        {/* chapter marker */}
        <span
          className="mb-6 inline-block uppercase"
          style={{
            fontFamily: "var(--font-mono), Consolas, monospace",
            fontSize: "0.72rem",
            letterSpacing: "0.3em",
            color: CRIMSON,
          }}
        >
          CH.02 · The Long Wait · 2009-2022
        </span>

        {/* heading — clean, no gradient */}
        <h2
          className="font-playfair font-black"
          style={{
            fontSize: "clamp(2.8rem, 7.5vw, 5.6rem)",
            lineHeight: 0.98,
            letterSpacing: "-0.02em",
            color: CREAM,
          }}
        >
          So close, so often.
        </h2>

        <p
          className="mt-6 max-w-[46ch]"
          style={{
            fontFamily: "var(--font-mono), Consolas, monospace",
            fontSize: "0.82rem",
            lineHeight: 1.9,
            color: `${CREAM}66`,
          }}
        >
          Five times within reach of the cup. Five times it slipped away.
          Tap a year to relive it.
        </p>

        {/* ── timeline ── */}
        <div className="relative mt-20 md:mt-24">
          {/* connector hairline — desktop only, through the node centres */}
          <div
            aria-hidden
            className="hidden md:block absolute"
            style={{
              top: NODE / 2,
              left: NODE / 2,
              right: NODE / 2,
              height: 1,
              background:
                "linear-gradient(90deg, rgba(245,240,232,0) 0%, rgba(245,240,232,0.16) 12%, rgba(245,240,232,0.16) 88%, rgba(245,240,232,0) 100%)",
            }}
          />

          <div className="relative flex flex-col items-center gap-12 md:flex-row md:items-start md:justify-between md:gap-0">
            {CLOSE.map((s) => {
              const active = s.year === year;
              return (
                <div
                  key={s.year}
                  className="relative z-10 flex flex-col items-center gap-4"
                >
                  <button
                    onClick={() => setYear(s.year)}
                    aria-pressed={active}
                    aria-label={`${s.year}, ${s.finish}`}
                    className="thewait-node"
                    style={{
                      width: NODE,
                      height: NODE,
                      borderRadius: "50%",
                      cursor: "pointer",
                      padding: 0,
                      background:
                        "radial-gradient(130% 130% at 50% 18%, #272727 0%, #151515 45%, #0b0b0b 100%)",
                      border: active
                        ? `1px solid ${CRIMSON}99`
                        : "1px solid rgba(245,240,232,0.10)",
                      boxShadow: active
                        ? "inset 0 1px 1px rgba(255,255,255,0.14), inset 0 -8px 20px rgba(0,0,0,0.6), 0 14px 34px rgba(0,0,0,0.55), 0 0 30px rgba(200,16,46,0.32)"
                        : "inset 0 1px 1px rgba(255,255,255,0.12), inset 0 -8px 20px rgba(0,0,0,0.6), 0 14px 34px rgba(0,0,0,0.55)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <span
                      data-nums
                      style={{
                        fontFamily: "var(--font-mono), Consolas, monospace",
                        fontSize: "1rem",
                        letterSpacing: "0.04em",
                        color: active ? CREAM : `${CREAM}80`,
                        transition: "color 0.25s ease",
                      }}
                    >
                      {s.year}
                    </span>
                  </button>

                  {/* stage reached — the depth of the near-miss */}
                  <span
                    className="uppercase"
                    style={{
                      fontFamily: "var(--font-mono), Consolas, monospace",
                      fontSize: "0.6rem",
                      letterSpacing: "0.16em",
                      textAlign: "center",
                      color: active ? `${CREAM}CC` : `${CREAM}40`,
                      transition: "color 0.25s ease",
                    }}
                  >
                    {s.result}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── readout for the selected season ── */}
        <div className="mx-auto mt-20 max-w-xl text-center">
          <div
            data-nums
            className="font-playfair"
            style={{
              fontSize: "clamp(2.6rem, 6vw, 3.4rem)",
              lineHeight: 1,
              color: CREAM,
            }}
          >
            {selected.year}
          </div>
          <div
            className="mt-3 uppercase"
            style={{
              fontFamily: "var(--font-mono), Consolas, monospace",
              fontSize: "0.72rem",
              letterSpacing: "0.2em",
              color: CRIMSON,
            }}
          >
            {selected.finish}
          </div>
          <p
            className="mx-auto mt-6"
            style={{
              maxWidth: "48ch",
              fontFamily: "var(--font-inter), system-ui, sans-serif",
              fontSize: "0.95rem",
              lineHeight: 1.8,
              color: `${CREAM}99`,
              minHeight: "3.4em",
            }}
          >
            {selected.description}
          </p>
        </div>
      </div>
    </section>
  );
}
