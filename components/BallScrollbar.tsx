"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./BallScrollbar.module.css";
import { scrollToY, scrollToSection } from "@/lib/lenis";

const BALL = 22; // ball diameter, px
const INSET = 14; // lane inset from viewport top/bottom, matches .lane CSS
const NAV_OFFSET = 60; // scroll offset under the fixed navbar (same as Navbar)

// label → the section's aria-label (same addressing scheme as Navbar/Footer)
const SECTIONS: { label: string; target: string }[] = [
  { label: "Seasons", target: "RCB season timeline, 2008 to 2026" },
  { label: "Legends", target: "Hall of Legends" },
  { label: "Squad", target: "Current Squad" },
  { label: "Fixtures", target: "Match Centre" },
  { label: "Widgets", target: "Desktop widget" },
  { label: "Wallpapers", target: "Wallpapers Vault" },
  { label: "From the stands", target: "The 12th Man Speaks" },
];

interface Marker {
  label: string;
  top: number; // absolute document y of the section
  progress: number; // 0..1 position along the scroll range
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export default function BallScrollbar() {
  const [active, setActive] = useState(false);
  const [markers, setMarkers] = useState<Marker[]>([]);

  const rootRef = useRef<HTMLDivElement>(null);
  const posRef = useRef<HTMLDivElement>(null);
  const squashRef = useRef<HTMLDivElement>(null);
  const seamRef = useRef<SVGGElement>(null);
  const trailUpRef = useRef<HTMLDivElement>(null);
  const trailDownRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);

  const markersRef = useRef<Marker[]>([]);
  const dragRef = useRef<{ grabOffset: number } | null>(null);
  const reducedRef = useRef(false);

  // The ball earns its place only on fine-pointer, desktop-width viewports —
  // phones keep their native (invisible) scrolling untouched.
  useEffect(() => {
    const decide = () =>
      setActive(
        window.matchMedia("(pointer: fine)").matches && window.innerWidth >= 768
      );
    decide();
    window.addEventListener("resize", decide);
    return () => window.removeEventListener("resize", decide);
  }, []);

  useEffect(() => {
    if (!active) return;

    // Hides the native scrollbar (rules live in globals.css) — scoped to a
    // class so native scrolling chrome returns the moment the ball retires.
    document.documentElement.classList.add("ball-scrollbar");
    reducedRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    // measured when something changes size, never inside the frame loop: reading it
    // there makes the browser lay the whole page out again on every frame
    let max = 0;
    let lane = 0;

    const computeMarkers = () => {
      max = document.documentElement.scrollHeight - window.innerHeight;
      lane = rootRef.current?.clientHeight ?? 0;
      if (max <= 0) {
        markersRef.current = [];
        setMarkers([]);
        return;
      }
      const next: Marker[] = [];
      for (const s of SECTIONS) {
        const el = document.querySelector(`section[aria-label="${s.target}"]`);
        if (!el) continue;
        const top = el.getBoundingClientRect().top + window.scrollY;
        next.push({
          label: s.label,
          top,
          progress: clamp01((top - NAV_OFFSET) / max),
        });
      }
      markersRef.current = next;
      setMarkers(next);
    };

    computeMarkers();
    // Re-measure when the document grows/shrinks (images, fonts, live data).
    const ro = new ResizeObserver(computeMarkers);
    ro.observe(document.body);
    window.addEventListener("resize", computeMarkers);

    let rafId = 0;
    let lastY = window.scrollY;
    let velocity = 0;
    let lastProgress = 0;
    let bounceCooldown = 0;
    let currentLabel = "";
    let lastPct = -1;

    const bounce = (edge: "top" | "bottom") => {
      const sq = squashRef.current;
      if (!sq) return;
      sq.classList.remove(styles.bounceTop, styles.bounceBottom);
      // Restart the keyframe animation even if the same class re-applies.
      void sq.offsetWidth;
      sq.classList.add(edge === "top" ? styles.bounceTop : styles.bounceBottom);
      bounceCooldown = 40;
    };

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const root = rootRef.current;
      const pos = posRef.current;
      if (!root || !pos) return;

      const y = window.scrollY;
      const rawV = y - lastY;
      lastY = y;
      velocity = velocity * 0.82 + rawV * 0.18;

      const progress = max > 0 ? clamp01(y / max) : 0;
      const travel = lane - 2 * INSET - BALL;
      pos.style.transform = `translate3d(0, ${INSET + progress * travel}px, 0)`;

      const pct = Math.round(progress * 100);
      if (pct !== lastPct) {
        lastPct = pct;
        root.setAttribute("aria-valuenow", String(pct));
      }

      if (!reducedRef.current) {
        // Expressive roll — rotation follows distance, Lenis supplies the ease.
        seamRef.current?.setAttribute(
          "transform",
          `rotate(${(y * 0.45) % 360} 11 11)`
        );

        // Ember streak, scaled by smoothed velocity, trailing behind travel.
        const t = Math.min(1, Math.abs(velocity) / 45);
        const show = t > 0.06 ? t : 0;
        const up = trailUpRef.current;
        const down = trailDownRef.current;
        if (up && down) {
          up.style.opacity = velocity > 0 ? String(show * 0.85) : "0";
          up.style.transform = `scaleY(${velocity > 0 ? show : 0})`;
          down.style.opacity = velocity < 0 ? String(show * 0.85) : "0";
          down.style.transform = `scaleY(${velocity < 0 ? show : 0})`;
        }

        if (bounceCooldown > 0) bounceCooldown -= 1;
        if (bounceCooldown === 0 && Math.abs(velocity) > 8) {
          if (progress >= 0.999 && lastProgress < 0.999) bounce("bottom");
          else if (progress <= 0.001 && lastProgress > 0.001) bounce("top");
        }
      }
      lastProgress = progress;

      // Current-section label (revealed on hover/drag via CSS).
      if (labelRef.current) {
        const anchor = y + window.innerHeight * 0.35;
        let label = "Start";
        for (const m of markersRef.current) {
          if (m.top <= anchor) label = m.label;
        }
        if (label !== currentLabel) {
          currentLabel = label;
          labelRef.current.textContent = label;
        }
      }
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("resize", computeMarkers);
      document.documentElement.classList.remove("ball-scrollbar");
    };
  }, [active]);

  // ── Drag / track-scrub ──

  const scrollToPointer = useCallback((clientY: number, grabOffset: number) => {
    const root = rootRef.current;
    if (!root) return;
    const rect = root.getBoundingClientRect();
    const travel = rect.height - 2 * INSET - BALL;
    if (travel <= 0) return;
    const ballCenter = clientY - grabOffset;
    const ratio = clamp01((ballCenter - rect.top - INSET - BALL / 2) / travel);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    // immediate: a dragged thumb has to sit under the cursor exactly.
    // Any interpolation here reads as the ball lagging the pointer.
    scrollToY(ratio * max, { immediate: true });
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      // Markers handle their own clicks.
      if ((e.target as HTMLElement).closest("button")) return;
      e.preventDefault();
      const root = rootRef.current;
      const pos = posRef.current;
      if (!root || !pos) return;

      const ballRect = pos.getBoundingClientRect();
      const onBall =
        e.clientY >= ballRect.top - 4 && e.clientY <= ballRect.bottom + 4;
      // Grabbing the ball keeps it under the cursor; clicking the lane scrubs
      // straight to that spot.
      const grabOffset = onBall
        ? e.clientY - (ballRect.top + ballRect.height / 2)
        : 0;
      dragRef.current = { grabOffset };
      root.classList.add(styles.dragging);
      try {
        root.setPointerCapture(e.pointerId);
      } catch {
        // Pointer already released (or synthetic) — drag still works via
        // the move/up handlers on the root.
      }
      if (!onBall) scrollToPointer(e.clientY, 0);
    },
    [scrollToPointer]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag) return;
      scrollToPointer(e.clientY, drag.grabOffset);
    },
    [scrollToPointer]
  );

  const endDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    const root = rootRef.current;
    if (root) {
      root.classList.remove(styles.dragging);
      if (root.hasPointerCapture(e.pointerId)) {
        root.releasePointerCapture(e.pointerId);
      }
    }
  }, []);

  const goToSection = useCallback((target: string) => {
    scrollToSection(target, { offset: -NAV_OFFSET });
  }, []);

  if (!active) return null;

  return (
    <div
      ref={rootRef}
      className={styles.root}
      role="scrollbar"
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
      // role="scrollbar" requires naming what it scrolls
      aria-controls="page-main"
      aria-label="Page scrollbar"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <div className={styles.lane} aria-hidden="true">
        {markers.map((m) => {
          const section = SECTIONS.find((s) => s.label === m.label);
          return (
            <button
              key={m.label}
              className={styles.marker}
              style={{ top: `${m.progress * 100}%` }}
              aria-label={`Scroll to ${m.label}`}
              onClick={() => section && goToSection(section.target)}
            />
          );
        })}
      </div>

      <div ref={posRef} className={styles.pos}>
        <div ref={trailUpRef} className={styles.trailUp} aria-hidden="true" />
        <div
          ref={trailDownRef}
          className={styles.trailDown}
          aria-hidden="true"
        />
        <div className={styles.hover}>
          <div ref={squashRef} className={styles.squash}>
            <svg
              className={styles.ballSvg}
              viewBox="0 0 22 22"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="bs-leather" cx="35%" cy="30%" r="78%">
                  <stop offset="0%" stopColor="#E04038" />
                  <stop offset="55%" stopColor="#C8102E" />
                  <stop offset="100%" stopColor="#7A1015" />
                </radialGradient>
              </defs>
              {/* leather — shading stays put while the seam rolls */}
              <circle cx="11" cy="11" r="10.5" fill="url(#bs-leather)" />
              <g ref={seamRef}>
                {/* seam band */}
                <path
                  d="M 8.6 1.9 C 5.2 6.4, 5.2 15.6, 8.6 20.1 L 13.4 20.1 C 16.8 15.6, 16.8 6.4, 13.4 1.9 Z"
                  fill="rgba(122, 16, 21, 0.55)"
                />
                {/* stitching */}
                <path
                  d="M 8.6 1.9 C 5.2 6.4, 5.2 15.6, 8.6 20.1"
                  fill="none"
                  stroke="#F5F0E8"
                  strokeWidth="0.8"
                  strokeDasharray="1.5 1.4"
                  strokeLinecap="round"
                  opacity="0.85"
                />
                <path
                  d="M 13.4 1.9 C 16.8 6.4, 16.8 15.6, 13.4 20.1"
                  fill="none"
                  stroke="#F5F0E8"
                  strokeWidth="0.8"
                  strokeDasharray="1.5 1.4"
                  strokeLinecap="round"
                  opacity="0.85"
                />
              </g>
              {/* specular gloss, above the rolling seam */}
              <ellipse
                cx="7.5"
                cy="6"
                rx="3.6"
                ry="2.4"
                fill="#FFFFFF"
                opacity="0.16"
                transform="rotate(-28 7.5 6)"
              />
            </svg>
          </div>
        </div>
        <div ref={labelRef} className={styles.label}>
          Start
        </div>
      </div>
    </div>
  );
}
