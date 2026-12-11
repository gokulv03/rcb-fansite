import type { PropName } from "../props";
import type { FilmNews, FilmOrder } from "./film";
import type { News, Order } from "./showroom";

export type Kind = "showroom" | "delivery" | "moments";
export type Open<K extends Kind> = { kind: K; small: boolean } & (K extends "showroom" ? { names: PropName[] } : unknown);
type Ask<K extends Kind> = K extends "showroom" ? Order : FilmOrder;
type Tell<K extends Kind> = K extends "showroom" ? News : FilmNews;

/** A web font, as the page declared it: a worker cannot see the page's stylesheets. */
export interface Font {
  src: string;
  weight: string;
  stretch: string;
  range: string;
}

/** Everything that is lettered on anything. */
const TEXT = "EE SALA CUP NAMDE ಈ ಸಲ ಕಪ್ ನಮ್ದೇ BENGALURU CHINNASWAMY HOME BATBOWL RCB seasons days as champions 0123456789:.";

function webFonts(family: string): Font[] {
  const first = family.split(",")[0].replace(/["']/g, "").trim();
  return Array.from(document.styleSheets).flatMap((sheet) => {
    let rules: CSSRule[] = [];
    try {
      rules = Array.from(sheet.cssRules);
    } catch {
      // somebody else's stylesheet, from an extension say
    }
    return rules.flatMap((r) => {
      if (!(r instanceof CSSFontFaceRule)) return [];
      const get = (k: string) => r.style.getPropertyValue(k);
      if (get("font-family").replace(/["']/g, "") !== first || !get("src").includes("url(")) return [];
      const base = sheet.href ?? location.href;
      const src = get("src").replace(/url\(["']?([^"')]+)["']?\)/g, (_, u) => `url("${new URL(u, base).href}")`);
      return [{ src, weight: get("font-weight") || "normal", stretch: get("font-stretch") || "normal", range: get("unicode-range") || "U+0-10FFFF" }];
    });
  });
}

/** Scenes are set up one at a time: two at once, and the one being watched stutters. */
let turn: Promise<unknown> = Promise.resolve();

/**
 * Puts a canvas in `holder` and a 3D scene on it, in a worker where the browser
 * allows that and on the page where it does not.
 */
export async function launch<K extends Kind>(holder: HTMLElement, className: string, open: Open<K>, hear: (n: Tell<K>) => void, urgent = false) {
  const before = turn;
  let next = () => {};
  turn = new Promise<void>((r) => (next = r));
  const told = hear;
  hear = (n) => {
    if (!("acted" in n)) next();
    told(n);
  };
  // one that is about to be seen does not queue, and nobody waits for ever
  if (!urgent) await Promise.race([before, new Promise((r) => setTimeout(r, 12000))]);
  const canvas = document.createElement("canvas");
  canvas.className = className;
  canvas.setAttribute("aria-hidden", "true");
  holder.replaceChildren(canvas);
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-anek");
  let send: (o: Ask<K>) => void;
  let end: () => void;

  if ("transferControlToOffscreen" in canvas && typeof Worker !== "undefined") {
    const worker = new Worker(new URL("./worker.ts", import.meta.url));
    const off = canvas.transferControlToOffscreen();
    worker.onmessage = (e: MessageEvent<Tell<K>>) => hear(e.data);
    worker.postMessage({ open, canvas: off, fonts: webFonts(family), text: TEXT }, [off]);
    send = (o) => worker.postMessage(o);
    end = () => worker.terminate();
  } else {
    await Promise.all([500, 600, 700, 800].map((w) => document.fonts.load(`${w} 40px ${family}`, TEXT)));
    const tell = hear as (n: unknown) => void;
    const stage =
      open.kind === "showroom"
        ? (await import("./showroom")).openStage({ ...(open as unknown as Open<"showroom">), canvas }, tell)
        : (await import("./film")).openFilm({ canvas, film: open.kind as "delivery" | "moments", small: open.small }, tell);
    send = stage.take as (o: Ask<K>) => void;
    end = stage.close;
  }

  const fit = () => send({ size: [canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio || 1] } as Ask<K>);
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  return {
    canvas,
    send,
    close() {
      next();
      ro.disconnect();
      end();
      canvas.remove();
    },
  };
}

/** Runs `go` when the reader has stopped scrolling for a moment, or when `el` gets close, whichever is first. `go` is told if it was the second. */
export function whenQuiet(el: Element, after: number, margin: string, go: (close: boolean) => void) {
  const t = performance.now();
  let scrolled = t;
  const onScroll = () => (scrolled = performance.now());
  const stop = () => {
    near.disconnect();
    clearInterval(quiet);
    window.removeEventListener("scroll", onScroll);
  };
  const begin = (close: boolean) => {
    stop();
    go(close);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  const quiet = setInterval(() => {
    const now = performance.now();
    if (now - t > after && now - scrolled > 500) begin(false);
  }, 150);
  const near = new IntersectionObserver(([e]) => e.isIntersecting && begin(true), { rootMargin: margin });
  near.observe(el);
  return stop;
}
