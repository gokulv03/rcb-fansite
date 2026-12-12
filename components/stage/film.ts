import type { Frame } from "../ball/delivery";
import type { Moment } from "../ball/moments";

export type FilmNews = { ready: true } | { failed: true };
export type FilmOrder = { size: [w: number, h: number, dpr: number] } | { shot: Frame | Moment };

/** Milliseconds of graphics work a frame may cost: half of one at sixty a second, so the page has room too. */
const BUDGET = 9;

/** A scroll film, run by messages: it is told which moment to show and draws it. */
export function openFilm({ canvas, film, small }: { canvas: HTMLCanvasElement | OffscreenCanvas; film: "delivery" | "moments"; small: boolean }, tell: (n: FilmNews) => void) {
  const cv = canvas as HTMLCanvasElement;
  let size: [number, number, number] = [1, 1, 1];
  let scene: { resize: (w: number, h: number, dpr: number, quality?: number) => void; render: (f: never) => void; dispose: () => void } | undefined;
  let shot: Frame | Moment | null = null;
  let quality = 1;
  let slow = 0;
  let last = 0;
  let since = 0;
  let ready = false;
  let gone = false;

  const draw = (now: number) => {
    const dt = now - last;
    last = now;
    if (!shot || !scene || gone) return;
    if (dt > 400) since = now;
    // a machine that slows down later on: give up a little more sharpness
    if (now - since > 2000 && dt < 100) {
      slow = Math.max(0, slow + (dt > 24 ? 1 : -0.6));
      if (slow > 40 && quality > 0.7) {
        slow = 0;
        quality -= 0.1;
        scene.resize(...size, quality);
      }
    }
    const f = shot;
    shot = null;
    scene.render(f as never);
  };

  /**
   * Draw the hardest moments and wait for the graphics card to finish each, then
   * pick a sharpness it can hold. Finding out during the scroll means changing
   * size during the scroll, and that is a hitch every time.
   */
  const settle = (draws: (() => void)[]) => {
    const gl = cv.getContext("webgl2") as WebGL2RenderingContext;
    const px = new Uint8Array(4);
    const time = (f: () => void) => {
      const t = performance.now();
      f();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return performance.now() - t;
    };
    const ms = Math.max(...draws.map((f) => Math.min(time(f), time(f), time(f), time(f), time(f))));
    quality = Math.min(1, Math.max(0.76, Math.sqrt(BUDGET / ms)));
    if (quality < 1) scene!.resize(...size, quality);
  };

  (async () => {
    // once through the moments unseen, so that nothing is compiled while it plays
    if (film === "delivery") {
      const d = (await import("../ball/delivery")).createDelivery(cv, small);
      scene = d;
      d.resize(...size);
      await d.warm();
      const at = (p: number) => () => d.render({ p, time: 0, intro: p ? 9 : 0, spinX: 0, spinY: 0, mx: 0, my: 0, land: [0, 0] });
      for (const p of [0.16, 0.28, 0.37, 0.48, 0.65, 0.84, 0.95]) {
        if (gone) return;
        at(p)();
        await new Promise((r) => setTimeout(r));
      }
      settle([at(0.16), at(0.28), at(0.42), at(0.65), at(0.83)]);
      at(0)();
    } else {
      const m = await (await import("../ball/moments")).createMoments(cv, small);
      scene = m;
      m.resize(...size);
      await m.warm();
      const at = (p: number) => () => m.render({ p: Math.max(0, p), time: 0, mx: 0, my: 0, dive: Math.min(1, 1 + p), pitch: [0, 0, 0.2] });
      for (const p of [-0.6, -0.3, 0.15, 0.4, 0.66, 0.72, 0.9]) {
        if (gone) return;
        at(p)();
        await new Promise((r) => setTimeout(r, 30));
      }
      settle([at(-0.6), at(0.15), at(0.4), at(0.66), at(0.9)]);
    }
    if (gone) return scene.dispose();
    ready = true;
    tell({ ready: true });
  })().catch(() => tell({ failed: true }));

  return {
    take(o: FilmOrder) {
      if ("size" in o) {
        size = o.size;
        scene?.resize(...size, quality);
      } else {
        // only the latest matters: if a frame runs long, the ones it missed are skipped
        if (ready && !shot) requestAnimationFrame(draw);
        if (ready) shot = o.shot;
      }
    },
    close() {
      gone = true;
      if (ready) scene?.dispose();
    },
  };
}
