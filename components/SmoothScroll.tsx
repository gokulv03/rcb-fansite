"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { setLenis } from "@/lib/lenis";

gsap.registerPlugin(ScrollTrigger);

/**
 * Global smooth-scroll via Lenis. Interpolates wheel/touch scrolling for a
 * buttery, high-end feel. Disabled entirely under prefers-reduced-motion so
 * motion-sensitive users get instant native scrolling. Renders nothing.
 *
 * The instance is published to lib/lenis so navigation, the footer, and the
 * ball scrollbar can drive it directly instead of firing native scrolls for
 * Lenis to chase.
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
      // lerp is the fraction of remaining distance covered each frame, so
      // lower means a longer tail and a glidier feel. 0.1 is the stock
      // default; 0.075 keeps momentum noticeably longer without tipping
      // into the floaty, disconnected feel below ~0.05.
      lerp: 0.075,
      smoothWheel: true,
      // Slightly under 1 so a single wheel notch travels less and the
      // interpolation has more to smooth. A big multiplier makes each notch
      // a jump that no amount of easing can soften.
      wheelMultiplier: 0.9,
      // Touch devices otherwise fall back to native scrolling, which is
      // where the two feel most different.
      syncTouch: true,
    });

    setLenis(lenis);

    // ScrollTrigger reads the scroll position; Lenis owns it. Without this
    // handshake the two disagree by however far Lenis has left to
    // interpolate, which is survivable for fade-ins but makes a pinned
    // section visibly jitter.
    lenis.on("scroll", ScrollTrigger.update);

    // Drive Lenis from GSAP's ticker rather than an owned rAF loop, so the
    // two share one loop instead of racing in separate ones. GSAP passes
    // seconds, Lenis expects milliseconds.
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    // GSAP's lag smoothing pauses the ticker after a long frame, which would
    // freeze the scroll mid-glide on a slow paint.
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.off("scroll", ScrollTrigger.update);
      setLenis(null);
      lenis.destroy();
    };
  }, []);

  return null;
}
