import type Lenis from "lenis";

/**
 * Shared handle on the page's Lenis instance.
 *
 * Without this, the instance lives and dies inside SmoothScroll's effect and
 * nothing else can reach it. Programmatic scrolls then fall back to native
 * window.scrollTo, which Lenis merely observes and chases. That happens to
 * look smooth, but it gives up every knob worth having: duration, easing,
 * offset, and the ability to jump instantly when a drag needs it.
 */
let instance: Lenis | null = null;

export function setLenis(l: Lenis | null) {
  instance = l;
}

export function getLenis() {
  return instance;
}

interface ScrollOptions {
  /** seconds. Ignored when immediate is set. */
  duration?: number;
  /** skip the interpolation entirely, for drag-tracking */
  immediate?: boolean;
  /** px offset applied to the target, e.g. to clear the fixed navbar */
  offset?: number;
}

/**
 * Scroll to an absolute Y position through Lenis when it is running, falling
 * back to native scrolling when it is not.
 *
 * Lenis is deliberately absent under prefers-reduced-motion, so the fallback
 * is a real code path rather than defensive padding: it is what motion
 * sensitive users get, and it must stay instant for them.
 */
export function scrollToY(y: number, opts: ScrollOptions = {}) {
  const { duration = 1.1, immediate = false, offset = 0 } = opts;
  const lenis = getLenis();
  const target = y + offset;

  if (lenis) {
    lenis.scrollTo(target, {
      duration,
      immediate,
      // Standard ease-out-expo. Decelerates hard at the end, which reads as
      // arriving rather than coasting.
      easing: (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    });
    return;
  }

  window.scrollTo({
    top: target,
    behavior: immediate ? "auto" : "smooth",
  });
}

/** Scroll to a section by its aria-label, the site's addressing scheme. */
export function scrollToSection(ariaLabel: string, opts: ScrollOptions = {}) {
  const el = document.querySelector(`[aria-label="${ariaLabel}"]`);
  if (!el) return;
  // a section can ask to be entered further in, with a scroll margin
  const y = el.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
  scrollToY(y, opts);
}
