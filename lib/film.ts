/**
 * Plays a 3D scene against the scroll: a tall section, a sticky stage, and
 * every frame worked out from how far through the section you are.
 */

interface Reel {
  resize: (w: number, h: number, quality?: number) => void;
}

// Shared between films: if one had to give up sharpness, the next starts there.
let quality = 1;

export function runFilm(el: HTMLElement, canvas: HTMLCanvasElement, scene: Reel, draw: (p: number, now: number) => void) {
  const fit = () => scene.resize(canvas.clientWidth, canvas.clientHeight, quality);
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  let visible = false;
  let since = 0;
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    since = performance.now();
  });
  io.observe(el);

  let raf = 0;
  let p = -1;
  let last = 0;
  let slow = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = now - last;
    last = now;
    if (!visible) return;
    // if frames keep arriving late, give up a little sharpness for speed
    if (now - since > 2500 && dt < 100) {
      slow = Math.max(0, slow + (dt > 18 ? 1 : -0.6));
      if (slow > 20 && quality > 0.76) {
        slow = 0;
        quality = Math.max(0.76, quality - 0.08);
        fit();
      }
    }
    const r = el.getBoundingClientRect();
    const target = Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight)));
    p = p < 0 ? target : p + (target - p) * 0.12;
    draw(p, now);
  };
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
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
