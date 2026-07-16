"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { SEASONS, moodColor, type Season } from "@/lib/seasons";
import SplitFlapNumber from "./SplitFlap";
import styles from "./SeasonTimeline.module.css";

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

// Only the championship years are shown as chapters — the full season-by-season
// history was too long to scroll through.
const TIMELINE_SEASONS = SEASONS.filter((s) => s.champion);

/* Fires once when the element first scrolls into view. Used to trigger the
   split-flap flip and the mood-bar fill, per the brief's Intersection
   Observer requirement (kept independent of the GSAP scroll pinning). */
function useInView<T extends Element>(rootMargin = "-15% 0px -15% 0px") {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin, threshold: 0.2 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin]);

  return { ref, inView };
}

function Stat({
  value,
  active,
  unit,
  who,
}: {
  value: number;
  active: boolean;
  unit: string;
  who?: string;
}) {
  return (
    <div className="flex flex-col items-start gap-2">
      <SplitFlapNumber
        value={value}
        active={active}
        className="font-playfair font-normal text-3xl md:text-4xl text-[#F5F0E8]"
      />
      <div className="leading-tight">
        <span className="block uppercase text-[#C8102E]" style={{ fontSize: "0.65rem", letterSpacing: "0.2em", opacity: 0.6 }}>
          {unit}
        </span>
        {who && (
          <span className="block text-[#F5F0E8]/45 mt-0.5" style={{ fontSize: "0.65rem", letterSpacing: "0.1em" }}>{who}</span>
        )}
      </div>
    </div>
  );
}

function MoodBar({ mood, active }: { mood: number; active: boolean }) {
  const pct = Math.round(mood * 100);
  return (
    <div className="w-full max-w-md">
      <div
        className="relative h-1.5 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: "rgba(245,240,232,0.07)" }}
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{
            width: active ? `${pct}%` : "0%",
            backgroundColor: moodColor(mood),
            boxShadow: `0 0 12px ${moodColor(mood)}66`,
            transition:
              "width 1.1s cubic-bezier(0.16,1,0.3,1) 0.15s, background-color 0.4s ease",
          }}
        />
      </div>
      <div className="mt-2 flex justify-between text-[10px] lowercase tracking-wide text-[#F5F0E8]/30">
        <span>heartbreak</span>
        <span>glory</span>
      </div>
    </div>
  );
}

function Chapter({ season }: { season: Season }) {
  const { ref, inView } = useInView<HTMLDivElement>();

  return (
    <article className="rcb-chapter relative flex min-h-[55dvh] items-center overflow-hidden">
      {/* faint year watermark for depth */}
      <span
        aria-hidden
        className="pointer-events-none absolute -right-4 top-1/2 -translate-y-1/2 select-none font-playfair font-black leading-none text-white/[0.02]"
        style={{ fontSize: "clamp(12rem, 34vw, 30rem)" }}
      >
        {season.year}
      </span>

      <div className="mx-auto w-full max-w-site px-6 md:px-10">
        <div
          className={`rcb-chapter-inner ${styles.reveal} grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16`}
        >
          {/* Left: the year with a timeline node */}
          <div className="relative flex items-center gap-5">
            <div className="hidden flex-col items-center sm:flex">
              <span
                className="h-3 w-3 rounded-full"
                style={{
                  backgroundColor: moodColor(season.mood),
                  boxShadow: `0 0 16px ${moodColor(season.mood)}`,
                }}
              />
              <span className="mt-2 h-24 w-px bg-gradient-to-b from-white/15 to-transparent" />
            </div>
            <div className="flex flex-col gap-3">
              {season.champion && (
                <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#C8102E]/40 bg-[#C8102E]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C8102E]">
                  Champions
                </span>
              )}
              <h3
                className={`font-playfair font-normal leading-none ${
                  season.champion ? "text-[#F5F0E8]" : "text-[#C8102E]"
                }`}
                style={{ fontSize: "clamp(4.5rem, 13vw, 11rem)" }}
              >
                {season.year}
              </h3>
            </div>
          </div>

          {/* Right: narrative, stats, mood */}
          <div className="flex flex-col gap-8">
            <p className="max-w-[44ch] font-inter text-[#F5F0E8]/85" style={{ fontSize: "0.875rem", lineHeight: 1.75 }}>
              {season.description}
            </p>

            <div ref={ref} className="grid grid-cols-3 gap-6 md:gap-8">
              <Stat value={season.matches} active={inView} unit="Matches" />
              <Stat
                value={season.topBatRuns}
                active={inView}
                unit="Runs"
                who={season.topBat}
              />
              <Stat
                value={season.topBowlWkts}
                active={inView}
                unit="Wickets"
                who={season.topBowl}
              />
            </div>

            <MoodBar mood={season.mood} active={inView} />
          </div>
        </div>
      </div>
    </article>
  );
}

export default function SeasonTimeline() {
  const rootRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [navVisible, setNavVisible] = useState(false);

  useEffect(() => {
    if (reduce || !rootRef.current) return;

    const ctx = gsap.context(() => {
      const chapters = gsap.utils.toArray<HTMLElement>(".rcb-chapter");

      chapters.forEach((ch, i) => {
        // Reveal scrubbed to scroll position (no pinning). Scrub keeps it
        // smooth AND robust — it derives progress straight from scroll, so a
        // chapter is never left stuck hidden after a jump or a fresh load.
        const inner = ch.querySelector(".rcb-chapter-inner");
        if (inner) {
          gsap.fromTo(
            inner,
            { autoAlpha: 0, y: 48 },
            {
              autoAlpha: 1,
              y: 0,
              ease: "none",
              scrollTrigger: {
                trigger: ch,
                start: "top 85%",
                end: "top 45%",
                scrub: 0.6,
              },
            }
          );
        }

        // Track which season is centered for the dot nav.
        ScrollTrigger.create({
          trigger: ch,
          start: "top 55%",
          end: "bottom 45%",
          onEnter: () => setActiveIndex(i),
          onEnterBack: () => setActiveIndex(i),
        });
      });

      // Show the dot nav only while the timeline is on screen.
      ScrollTrigger.create({
        trigger: rootRef.current!,
        start: "top 80%",
        end: "bottom 20%",
        onToggle: (self) => setNavVisible(self.isActive),
      });

      // Recalculate once everything (fonts, layout) has settled.
      ScrollTrigger.refresh();
    }, rootRef);

    return () => {
      ctx.revert();
    };
  }, [reduce]);

  // Jump straight to a season via the dot nav. Without pinning, the element's
  // resting position is reliable; offset for the fixed navbar.
  const goToSeason = (i: number) => {
    const ch = document.querySelectorAll<HTMLElement>(".rcb-chapter")[i];
    if (!ch) return;
    const targetY = ch.getBoundingClientRect().top + window.scrollY - 72;
    gsap.to(window, {
      duration: 1,
      ease: "power2.inOut",
      scrollTo: { y: targetY, autoKill: false },
    });
  };

  return (
    <section
      ref={rootRef}
      className="relative w-full"
      style={{ backgroundColor: "#0C0A09" }}
      aria-label="RCB season timeline, 2008 to 2026"
    >
      {/* Right-side season dot nav. Kept outside the smooth-content so it
          stays truly fixed (transformed ancestors break position: fixed). */}
      <nav
        aria-label="Jump to season"
        className="fixed right-3 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-2.5 sm:flex"
        style={{
          opacity: navVisible ? 1 : 0,
          pointerEvents: navVisible ? "auto" : "none",
          transition: "opacity 0.4s ease",
        }}
      >
        {TIMELINE_SEASONS.map((s, i) => {
          const active = i === activeIndex;
          return (
            <button
              key={s.year}
              type="button"
              onClick={() => goToSeason(i)}
              aria-label={`Go to ${s.year}${s.champion ? ", champions" : ""}`}
              aria-current={active ? "true" : undefined}
              className="group relative flex items-center justify-center p-1"
            >
              <span
                className="rounded-full transition-all duration-300"
                style={{
                  width: active ? 11 : 7,
                  height: active ? 11 : 7,
                  backgroundColor: active ? "#F5F0E8" : "#C8102E",
                  opacity: active ? 1 : 0.4,
                  boxShadow: active ? "0 0 12px #F5F0E8" : "none",
                }}
              />
                      <span className="pointer-events-none absolute right-6 whitespace-nowrap rounded bg-black/80 px-2 py-0.5 font-inter text-[#F5F0E8] uppercase opacity-0 transition-opacity duration-200 group-hover:opacity-100" style={{ fontSize: "0.75rem", letterSpacing: "0.12em" }}>
                {s.year}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Section intro */}
      <div
        className="mx-auto flex min-h-[35vh] max-w-site flex-col justify-center px-6 md:px-10"
        style={{ paddingTop: "min(12vh, 120px)", paddingBottom: "min(12vh, 120px)" }}
      >
        <span
          className="mb-5 inline-block uppercase"
          style={{
            fontFamily: "var(--font-mono), Consolas, monospace",
            fontSize: "0.72rem",
            letterSpacing: "0.3em",
            color: "#C8102E",
          }}
        >
          CH.03 · The Summit
        </span>
        <h2
          className="font-playfair font-black text-[#F5F0E8]"
          style={{ fontSize: "clamp(2.8rem, 7.5vw, 5.8rem)", lineHeight: 0.95, letterSpacing: "-0.02em" }}
        >
          The cup came <span style={{ fontStyle: "italic", color: "#C8102E" }}>home</span>.
        </h2>
        <p className="mt-6 max-w-[52ch] font-inter text-[#F5F0E8]/70" style={{ fontSize: "0.875rem", lineHeight: 1.75 }}>
          Eighteen years of almost, then the breakthrough. These are the seasons
          Bengaluru finally lifted the trophy.
        </p>
      </div>

      {TIMELINE_SEASONS.map((season) => (
        <Chapter key={season.year} season={season} />
      ))}
    </section>
  );
}
