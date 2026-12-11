"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { daysHome } from "@/lib/days";
import type { PropName } from "./props";
import { launch, whenQuiet } from "./stage/launch";
import type { News } from "./stage/showroom";
import s from "./Widget.module.css";

/*
 * The showroom: the Windows widgets, live. Each one has its own light and its
 * own word behind it. The same models are photographed for the app itself and
 * for the phone lock screens (desktop/art).
 */
const PIECES: { id: PropName; name: string; word: string; line: string; act: string; glow: [string, string, string] }[] = [
  { id: "mended", name: "Mended ball", word: "mended", line: "Eighteen pieces, one for every season it took, joined with gold.", act: "Break it", glow: ["#8c1020", "#b3661a", "#3a0510"] },
  { id: "smash", name: "Six", word: "smash", line: "Hit clean through your screen, and still in the glass.", act: "Hit it again", glow: ["#5c0f1c", "#26304a", "#2a0810"] },
  { id: "globe", name: "Snow globe", word: "home", line: "The Chinnaswamy on the night. Shake it and it rains red and gold.", act: "Shake it", glow: ["#7c0f1e", "#8a4d16", "#2c0610"] },
  { id: "tank", name: "Full tank", word: "bleed", line: "Crimson, filled to the level of your battery. Pick it up and it sloshes.", act: "Slosh it", glow: ["#9a0c1c", "#c05a1a", "#4a0410"] },
  { id: "storm", name: "Rain delay", word: "rain", line: "When it rains at the Chinnaswamy, it rains on your desktop.", act: "Call the rain", glow: ["#3c2030", "#8a3a1c", "#141a30"] },
  { id: "ball", name: "Match ball", word: "bold", line: "Stamped each day with how long the cup has been home.", act: "Spin it", glow: ["#8a1126", "#7a2a10", "#3a0510"] },
  { id: "cup", name: "The cup", word: "champions", line: "Both years on the plate, and the ball where the lid would be.", act: "Turn it", glow: ["#9a5a14", "#a01c26", "#4a1a06"] },
  { id: "coin", name: "Toss coin", word: "toss", line: "Bat or bowl. Let it settle an argument.", act: "Toss it", glow: ["#8c2212", "#a35a18", "#3c0a0c"] },
  { id: "stumps", name: "Stumps", word: "bowled", line: "Middle stump, whenever the day needs it.", act: "Bowl", glow: ["#b3170c", "#6a0c06", "#4a0508"] },
  { id: "floodlight", name: "Floodlight clock", word: "lights", line: "It tells the real time, one lamp at a time.", act: "Cut the power", glow: ["#1d4272", "#7a4a18", "#0b1c3a"] },
  { id: "eighteen", name: "Eighteen", word: "king", line: "Crimson and gold. You know whose it is.", act: "Turn it", glow: ["#ac0f24", "#c4671c", "#520812"] },
];

export default function Widget() {
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const words = useRef<(HTMLParagraphElement | null)[]>([]);
  const dock = useRef<HTMLDivElement>(null);
  const wanted = useRef(0);
  const play = useRef<() => void>(() => {});
  const [at, setAt] = useState(0);
  const [call, setCall] = useState("");
  const [days, setDays] = useState(0);
  const [power, setPower] = useState(0);
  const [rain, setRain] = useState<boolean | null>(null);

  const go = useCallback((i: number) => {
    const n = Math.max(0, Math.min(PIECES.length - 1, i));
    wanted.current = n;
    setAt(n);
    setCall("");
    const d = dock.current;
    const b = d?.children[n] as HTMLElement | undefined;
    if (d && b) d.scrollTo({ left: b.offsetLeft - (d.clientWidth - b.clientWidth) / 2, behavior: "smooth" });
  }, []);

  useEffect(() => {
    setDays(daysHome());
    const el = stage.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let gone = false;
    let stop = () => {};

    const open = async (urgent: boolean) => {
      let hear: (n: News) => void = () => {};
      const { canvas: cv, send: order, close } = await launch(
        frame.current!,
        s.canvas,
        { kind: "showroom", names: PIECES.map((p) => p.id), small: window.innerWidth < 768 },
        (n) => hear(n),
        urgent,
      );
      if (gone) return close();
      // the two that know something: your battery, where the browser will say, and the weather in Bengaluru
      (navigator as Navigator & { getBattery?: () => Promise<EventTarget & { level: number }> }).getBattery?.().then((b) => {
        const read = () => {
          if (gone) return;
          order({ battery: b.level });
          setPower(Math.round(b.level * 100));
        };
        read();
        b.addEventListener("levelchange", read);
      }, () => {});
      fetch("/api/rain").then((r) => r.json()).then((w: { raining: boolean | null }) => {
        if (gone) return;
        order({ rain: !!w.raining });
        setRain(w.raining);
      }, () => {});
      let raf = 0;
      let seen = false;
      let pos = wanted.current;
      let enter = calm ? 1 : 0;
      let last = 0;
      // models are put on the graphics card while nobody is scrolling
      let still = 0;
      const moving = () => {
        if (!still) order({ moving: true });
        clearTimeout(still);
        still = window.setTimeout(() => {
          still = 0;
          order({ moving: false });
        }, 220);
      };
      window.addEventListener("scroll", moving, { passive: true });

      play.current = () => {
        setCall("");
        order({ act: wanted.current });
      };

      let asked = 0;
      const tick = (now: number) => {
        raf = requestAnimationFrame(tick);
        const dt = now - last;
        last = now;
        if (!seen) return;
        if (asked !== wanted.current) order({ want: (asked = wanted.current) });
        const d = wanted.current - pos;
        pos = calm || Math.abs(d) < 0.0005 ? wanted.current : pos + d * Math.min(1, dt * 0.0062);
        enter += (1 - enter) * 0.06;
        order({ look: [pos, now / 1000, enter] });
        PIECES.forEach((_, i) => {
          const k = Math.max(0, 1 - Math.abs(i - pos) * 1.15);
          const l = layers.current[i];
          const w = words.current[i];
          if (l) {
            l.style.opacity = k.toFixed(3);
            l.style.visibility = k ? "visible" : "hidden";
          }
          if (w) {
            w.style.opacity = k.toFixed(3);
            w.style.visibility = k ? "visible" : "hidden";
            w.style.transform = `translate3d(${((i - pos) * 46).toFixed(2)}vw, 0, 0)`;
          }
        });
      };
      const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting));
      io.observe(el);

      // mouse: drag turns it, a click plays it, a click at either side moves on
      // touch: a swipe moves on, a tap plays it
      let from: { x: number; y: number; lx: number; ly: number; moved: boolean } | null = null;
      const down = (e: PointerEvent) => {
        from = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
        if (e.pointerType === "mouse") cv.setPointerCapture(e.pointerId);
      };
      const move = (e: PointerEvent) => {
        if (!from) return;
        if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 6) from.moved = true;
        if (e.pointerType === "mouse" && from.moved) order({ turn: [wanted.current, e.clientX - from.lx, e.clientY - from.ly] });
        from.lx = e.clientX;
        from.ly = e.clientY;
      };
      const up = (e: PointerEvent) => {
        if (!from) return;
        const dx = e.clientX - from.x;
        if (e.pointerType !== "mouse" && Math.abs(dx) > 36) go(wanted.current - Math.sign(dx));
        else if (!from.moved) {
          const x = e.clientX / window.innerWidth;
          if (x < 0.16) go(wanted.current - 1);
          else if (x > 0.84) go(wanted.current + 1);
          else play.current();
        }
        from = null;
      };
      const cancel = (e: PointerEvent) => {
        // the browser takes over vertical drags; a sideways one is still ours
        if (from && Math.abs(from.lx - from.x) > 36) go(wanted.current - Math.sign(from.lx - from.x));
        from = null;
        void e;
      };
      cv.addEventListener("pointerdown", down);
      cv.addEventListener("pointermove", move);
      cv.addEventListener("pointerup", up);
      cv.addEventListener("pointercancel", cancel);
      stop = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("scroll", moving);
        clearTimeout(still);
        io.disconnect();
        close();
      };

      hear = (n) => {
        if (gone) return;
        if ("ready" in n) {
          raf = requestAnimationFrame(tick);
          cv.dataset.ready = "true";
        } else if ("acted" in n && n.side) setTimeout(() => !gone && wanted.current === n.acted && setCall(n.side), 1500);
      };
    };

    const quiet = whenQuiet(el, 6000, "90% 0px", (close) => void open(close).catch(() => {}));
    return () => {
      gone = true;
      quiet();
      stop();
    };
  }, [go]);

  const piece = PIECES[at];
  return (
    <section aria-label="Desktop widget" className={s.widget}>
      <div
        ref={stage}
        className={s.stage}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(at + 1);
          if (e.key === "ArrowLeft") go(at - 1);
        }}
      >
        {PIECES.map((p, i) => (
          <div
            key={p.id}
            ref={(n) => {
              layers.current[i] = n;
            }}
            aria-hidden="true"
            className={s.glow}
            style={{ "--a": p.glow[0], "--b": p.glow[1], "--c": p.glow[2], opacity: i ? 0 : 1, visibility: i ? "hidden" : "visible" } as React.CSSProperties}
          />
        ))}
        {PIECES.map((p, i) => (
          <p
            key={p.id}
            ref={(n) => {
              words.current[i] = n;
            }}
            aria-hidden="true"
            className={s.word}
            style={{ opacity: i ? 0 : 1, visibility: i ? "hidden" : "visible", fontSize: `min(${Math.round(176 / p.word.length)}vw, 46vw)` }}
          >
            {p.word}
          </p>
        ))}
        <div ref={frame} />

        <h2 className={s.title}>Yours to keep</h2>

        <div key={piece.id} className={s.info}>
          <h3>{piece.name}</h3>
          <p aria-live="polite">{call || piece.line}</p>
          {piece.id === "storm" && rain !== null && <p className={s.now}>{rain ? "It is raining there right now." : "It is dry there right now."}</p>}
          {piece.id === "tank" && power > 0 && (
            <p className={s.days}>
              {power} <span>% charged</span>
            </p>
          )}
          {piece.id === "ball" && days > 0 && (
            <p className={s.days}>
              {days} <span>days</span>
            </p>
          )}
        </div>

        <div className={s.acts}>
          <button className={s.act} onClick={() => play.current()}>
            {piece.act}
          </button>
          <a className={s.get} href="/downloads/Namde.exe" download>
            Get all eleven for Windows
          </a>
          <a className={s.phone} href={`/lockscreens/namde-${piece.id}.jpg`} download>
            Save lock screen
          </a>
        </div>

        <div ref={dock} className={s.dock} role="group" aria-label="Choose a widget">
          {PIECES.map((p, i) => (
            <button key={p.id} aria-label={p.name} aria-pressed={i === at} onClick={() => go(i)}>
              <Image src={`/widget/${p.id}.webp`} alt="" width={110} height={110} />
            </button>
          ))}
        </div>
      </div>

      <div className={s.notes}>
        <p>
          <b>On your laptop.</b> One 42 MB file for Windows 10 and 11, nothing to install. The widgets sit on your desktop.
          Drag them anywhere, click to play, right-click for sizes and the rest of the set. The rain cloud asks Open-Meteo for the weather; the others never go online.
        </p>
        <p>
          <b>The warning.</b> Windows will say the publisher is unknown, because a fan project has no paid certificate. To
          open it anyway, choose More info, then Run anyway.
        </p>
        <p>
          <b>On your phone.</b> Each one has a lock screen to match, with the top kept clear for the clock. Save it, then set
          it from your photos.
        </p>
      </div>
    </section>
  );
}
