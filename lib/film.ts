/**
 * Plays a 3D scene against the scroll: a tall section, a sticky stage, and
 * every frame worked out from how far through the section you are.
 */

/** `reel` is the length that plays, if the stage stays up for longer than that. */
export function runFilm(el: HTMLElement, draw: (p: number, now: number) => void, reel = el) {
  let visible = false;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(el);

  let raf = 0;
  let p = -1;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (!visible) return;
    const r = reel.getBoundingClientRect();
    const target = Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight)));
    p = p < 0 ? target : p + (target - p) * 0.12;
    draw(p, now);
  };
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
  };
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const ease = (t: number) => t * t * (3 - 2 * t);
/** In over [a,b], out over [c,d]. */
export const band = (p: number, a: number, b: number, c: number, d: number) =>
  ease(Math.min(clamp01((p - a) / (b - a)), 1 - clamp01((p - c) / (d - c))));

/** Fade and lift a caption with the film. */
export const show = (n: HTMLElement | null, o: number, rise: number) => {
  if (!n) return;
  n.style.opacity = o.toFixed(3);
  n.style.visibility = o < 0.01 ? "hidden" : "visible";
  n.style.transform = `translate3d(0, ${((1 - o) * rise).toFixed(1)}px, 0)`;
};
