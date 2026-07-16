"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const INK = "#0C0A09";
const CREAM = "#F5F0E8";
const RED = "#C8102E";

const TITLES = [
  {
    year: "2025",
    label: "The First Star",
    line: "Eighteen years of almost, erased in one unforgettable night. RCB, champions of India at last.",
  },
  {
    year: "2026",
    label: "Back-to-Back",
    line: "No longer the nearly men. Bengaluru defends the crown and turns a dream into a dynasty.",
  },
];

// Paper grain — a faint fractal-noise overlay so the cream isn't a flat fill.
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

function scrollToSection(target: string) {
  const el = document.querySelector(`[aria-label="${target}"]`);
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY - 60;
  window.scrollTo({ top: y, behavior: "smooth" });
}

export default function HonoursShowcase() {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const rise = (delay: number): React.CSSProperties => ({
    opacity: inView ? 1 : 0,
    transform: inView ? "translateY(0)" : "translateY(28px)",
    transition: `opacity 0.8s ease ${delay}s, transform 0.9s cubic-bezier(0.22,1,0.36,1) ${delay}s`,
  });

  const label: React.CSSProperties = {
    fontFamily: "var(--font-mono), Consolas, monospace",
    fontSize: "0.62rem",
    letterSpacing: "0.24em",
    textTransform: "uppercase",
  };

  return (
    <section
      ref={ref}
      aria-label="Honours"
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
        {/* ── Masthead kicker ── */}
        <div className="flex items-center gap-4" style={{ ...rise(0) }}>
          <span style={{ ...label, color: "#C8102E" }}>CH.04 · Honours</span>
          <span style={{ flex: 1, height: 1, background: "rgba(245,240,232,0.2)" }} />
          <span style={{ ...label, color: "rgba(245,240,232,0.45)" }}>Est. 2008 · Bengaluru</span>
        </div>

        {/* ── Main editorial spread ── */}
        <div
          className="mt-10 grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16"
        >
          {/* Left — headline */}
          <div style={{ ...rise(0.1) }}>
            <h2
              className="font-playfair font-black"
              style={{ fontSize: "clamp(3rem, 9vw, 7.5rem)", lineHeight: 0.92, letterSpacing: "-0.02em", color: CREAM }}
            >
              Champions
              <br />
              of <span style={{ fontStyle: "italic", color: RED }}>India</span>.
            </h2>
            <p
              className="mt-7 font-inter"
              style={{ fontSize: "1.02rem", lineHeight: 1.6, color: "rgba(245,240,232,0.65)", maxWidth: "42ch" }}
            >
              For eighteen seasons the wait defined them. Then, in one roaring
              Bengaluru night, everything changed, and the second star followed.
            </p>
            <button
              onClick={() => scrollToSection("RCB season timeline, 2008 to 2026")}
              className="hon-cta mt-8"
            >
              Relive the night →
            </button>
          </div>

          {/* Right — trophy in a lit vitrine, inverted against the dark page */}
          <div style={{ ...rise(0.2) }}>
            <div
              style={{
                position: "relative",
                overflow: "hidden",
                // warm spotlight so the cup reads as lit inside a display case
                background:
                  "radial-gradient(115% 90% at 50% 38%, #FCF8F0 0%, #F5F0E8 46%, #ECE3D3 100%)",
                borderRadius: 4,
                padding: "clamp(1.5rem, 4vw, 2.5rem)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                // outer shadow lifts the card off the dark page; inner warm
                // vignette deepens the vitrine
                boxShadow:
                  "0 34px 70px -34px rgba(0,0,0,0.75), inset 0 0 60px rgba(120,80,20,0.05)",
              }}
            >
              {/* paper grain — multiply so the cream reads as printed stock */}
              <span
                aria-hidden
                style={{
                  position: "absolute",
                  inset: 0,
                  zIndex: 0,
                  backgroundImage: GRAIN,
                  backgroundSize: "150px 150px",
                  opacity: 0.12,
                  mixBlendMode: "multiply",
                  pointerEvents: "none",
                }}
              />
              {/* archival mat frame */}
              <span
                aria-hidden
                style={{
                  position: "absolute",
                  inset: 15,
                  zIndex: 2,
                  border: "1px solid rgba(10,10,10,0.13)",
                  borderRadius: 2,
                  pointerEvents: "none",
                }}
              />

              <span style={{ ...label, position: "absolute", top: 16, left: 18, zIndex: 2, color: "rgba(10,10,10,0.4)" }}>
                Fig. 01
              </span>
              <span style={{ ...label, position: "absolute", top: 16, right: 18, zIndex: 2, color: "rgba(10,10,10,0.4)" }}>
                The Cup
              </span>
              <Image
                src="/trophy.png"
                alt="IPL Trophy"
                width={1536}
                height={1024}
                sizes="(max-width: 640px) 70vw, 300px"
                style={{
                  position: "relative",
                  zIndex: 1,
                  width: "min(300px, 70%)",
                  height: "auto",
                  margin: "1.5rem 0",
                  filter: "drop-shadow(0 20px 26px rgba(60,40,0,0.28))",
                }}
              />
              <div style={{ position: "relative", zIndex: 1, width: "100%", height: 1, background: "rgba(10,10,10,0.14)", marginBottom: 14 }} />
              <div className="flex w-full items-center justify-between" style={{ position: "relative", zIndex: 1 }}>
                <span style={{ ...label, color: "rgba(10,10,10,0.55)" }}>Indian Premier League</span>
                <span style={{ fontFamily: "var(--font-display), sans-serif", fontSize: "0.95rem", color: INK, letterSpacing: "0.06em" }}>
                  2025 · 2026
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── The two titles, as editorial entries ── */}
        <div className="mt-16 grid gap-px sm:grid-cols-2" style={{ background: "rgba(245,240,232,0.12)" }}>
          {TITLES.map((t, i) => (
            <div
              key={t.year}
              style={{
                background: INK,
                padding: "clamp(1.75rem, 4vw, 2.5rem)",
                ...rise(0.3 + i * 0.12),
              }}
            >
              <div className="flex items-start justify-between">
                <span
                  style={{
                    fontFamily: "var(--font-display), sans-serif",
                    fontSize: "clamp(3.2rem, 8vw, 5rem)",
                    lineHeight: 0.9,
                    color: CREAM,
                    letterSpacing: "0.01em",
                  }}
                >
                  {t.year}
                </span>
                <span
                  style={{
                    ...label,
                    color: RED,
                    marginTop: 8,
                    border: `1px solid ${RED}`,
                    borderRadius: 999,
                    padding: "4px 11px",
                  }}
                >
                  {t.label}
                </span>
              </div>
              <p
                className="mt-5 font-inter"
                style={{ fontSize: "0.9rem", lineHeight: 1.7, color: "rgba(245,240,232,0.6)" }}
              >
                {t.line}
              </p>
            </div>
          ))}
        </div>

        {/* ── Runners-up masthead ── */}
        <div
          className="mt-12 flex flex-wrap items-center gap-4 border-t pt-6"
          style={{ borderColor: "rgba(245,240,232,0.18)", ...rise(0.55) }}
        >
          <span style={{ ...label, color: "rgba(245,240,232,0.45)" }}>Runners-up</span>
          <span style={{ flex: 1, minWidth: 20, height: 1, background: "rgba(245,240,232,0.12)" }} />
          <span style={{ fontFamily: "var(--font-display), sans-serif", fontSize: "1.1rem", color: CREAM, letterSpacing: "0.08em" }}>
            2009 &nbsp;/&nbsp; 2011 &nbsp;/&nbsp; 2016
          </span>
        </div>
      </div>
    </section>
  );
}
