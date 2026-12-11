import type { Font, Kind, Open } from "./launch";

/*
 * Every 3D scene on the site runs in here. Building one takes up to a second of
 * solid work, and on the page's own thread that is a second when nothing scrolls.
 */

// The scenes letter things on canvases they ask `document` for. This is all of the page they use.
const scope = self as unknown as Record<string, unknown> & { fonts: FontFaceSet };
let family = "sans-serif";
scope.document = { createElement: () => new OffscreenCanvas(1, 1), documentElement: {} };
scope.getComputedStyle = () => ({ getPropertyValue: () => family });

// no WebGL in here, say: the page shows a photograph instead
self.addEventListener("unhandledrejection", () => self.postMessage({ failed: true }));

let take: ((o: never) => void) | undefined;
const waiting: unknown[] = [];

self.onmessage = async ({ data }: MessageEvent) => {
  if (!data.open) return take ? take(data as never) : void waiting.push(data);
  const { open, fonts, text, canvas } = data as { open: Open<Kind>; fonts: Font[]; text: string; canvas: OffscreenCanvas };
  for (const f of fonts) scope.fonts.add(new FontFace("Anek", f.src, { weight: f.weight, stretch: f.stretch, unicodeRange: f.range }));
  await Promise.all(["500", "600", "700", "800"].map((w) => scope.fonts.load(`${w} 40px Anek`, text))).then(
    () => (family = "Anek"),
    () => {},
  );
  const tell = (n: unknown) => self.postMessage(n);
  const stage =
    open.kind === "showroom"
      ? (await import("./showroom")).openStage({ ...(open as Open<"showroom">), canvas }, tell)
      : (await import("./film")).openFilm({ canvas, film: open.kind, small: open.small }, tell);
  take = stage.take;
  waiting.forEach((o) => take!(o as never));
};
