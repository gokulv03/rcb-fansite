"use client";

import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Global smooth-scroll via Lenis. Interpolates wheel/touch scrolling for a
 * buttery, high-end feel. Disabled entirely under prefers-reduced-motion so
 * motion-sensitive users get instant native scrolling. Renders nothing.
 */
export default function SmoothScroll() {
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const lenis = new Lenis({
      lerp: 0.1, // lower = smoother/glidier; 0.1 is the well-tuned default
      smoothWheel: true,
      wheelMultiplier: 1,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return null;
}
