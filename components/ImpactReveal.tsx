"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Slams its children into place the first time they scroll into view, with
 * an optional white impact frame over the section behind them.
 *
 * IntersectionObserver rather than a scroll listener on purpose: a scroll
 * handler runs on every frame and re-renders React with it. This fires once
 * per element and then disconnects.
 *
 * Motion is CSS-driven (see .slam / .ani-flash in globals.css) so nothing
 * re-renders after the class lands, and reduced-motion users get the content
 * immediately with no animation at all.
 */
export default function ImpactReveal({
  children,
  delay = 0,
  flash = false,
  shake = false,
  className = "",
}: {
  children: React.ReactNode;
  /** ms to hold before the hit. Anime timing holds, then strikes. */
  delay?: number;
  /** white impact frame, for section-opening beats */
  flash?: boolean;
  /** screen shake, reserved for the loudest moment on the page */
  shake?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [hit, setHit] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Honour the OS setting before observing anything: no observer, no
    // animation, content simply present.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setHit(true);
      return;
    }

    let timer: number | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        timer = window.setTimeout(() => setHit(true), delay);
      },
      { threshold: 0.25, rootMargin: "-8% 0px -8% 0px" }
    );
    io.observe(el);

    return () => {
      io.disconnect();
      if (timer) window.clearTimeout(timer);
    };
  }, [delay]);

  return (
    <div
      ref={ref}
      className={`slam ${hit ? "slam-hit" : ""} ${
        hit && shake ? "shake-hit" : ""
      } ${className}`}
    >
      {flash && hit && (
        <span
          aria-hidden="true"
          className="ani-flash pointer-events-none fixed inset-0 z-[70]"
          style={{ background: "#fff" }}
        />
      )}
      {children}
    </div>
  );
}
