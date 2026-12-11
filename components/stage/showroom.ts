import { createShowroom } from "../props/showroom";
import type { PropName } from "../props";

/*
 * The showroom, run by messages so that it can live in a worker. Building a
 * model takes up to a second of solid work; on the page's own thread that is a
 * second in which nothing scrolls.
 */
export interface Open {
  canvas: HTMLCanvasElement | OffscreenCanvas;
  names: PropName[];
  small: boolean;
}
export type Order =
  | { size: [w: number, h: number, dpr: number] }
  | { look: [pos: number, time: number, enter: number] }
  | { want: number }
  | { moving: boolean }
  | { act: number }
  | { turn: [i: number, dx: number, dy: number] }
  | { battery: number }
  | { rain: boolean };
export type News = { ready: true } | { failed: true } | { acted: number; side: string };

export function openStage({ canvas, names, small }: Open, tell: (n: News) => void) {
  const room = createShowroom(canvas as HTMLCanvasElement, names, small);
  let size: [number, number, number] = [1, 1, 1];
  let look: [number, number, number] | null = null;
  let want = 0;
  let quality = 1;
  let slow = 0;
  let last = 0;
  let moving = false;
  let gone = false;
  let clock = 0;

  const draw = (now: number) => {
    const dt = now - last;
    last = now;
    if (!look || gone) return;
    const [pos, time, enter] = look;
    look = null;
    // draw fewer pixels on a machine that cannot keep up
    if (dt < 100) {
      slow = Math.max(0, slow + (dt > 19 ? 1 : -0.6));
      if (slow > 24 && quality > 0.64) {
        slow = 0;
        quality -= 0.12;
        room.resize(...size, quality);
      }
    }
    room.render(pos, time, enter);
  };

  (async () => {
    await room.add(0);
    if (gone) return;
    tell({ ready: true });
    for (let i = 1; i < names.length; i++) {
      // whatever they jump to comes first
      if (!room.has(want)) await room.add(want);
      do await new Promise((r) => setTimeout(r, 120));
      while (moving && !gone);
      if (gone) return;
      await room.add(i);
    }
  })();

  return {
    take(o: Order) {
      if ("look" in o) {
        // only the latest matters: if a frame runs long, the ones it missed are skipped
        if (!look) requestAnimationFrame(draw);
        look = o.look;
        clock = o.look[1];
      } else if ("size" in o) {
        size = o.size;
        room.resize(...size, quality);
      } else if ("want" in o) want = o.want;
      else if ("moving" in o) moving = o.moving;
      else if ("act" in o) {
        if (room.play(o.act, clock)) tell({ acted: o.act, side: names[o.act] === "coin" ? room.side(o.act) : "" });
      } else if ("turn" in o) room.turn(...o.turn);
      else if ("battery" in o) room.battery(o.battery);
      else room.weather(o.rain);
    },
    close() {
      gone = true;
      room.dispose();
    },
  };
}
