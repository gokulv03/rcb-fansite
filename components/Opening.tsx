"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "./Opening.module.css";

// The opening is for the wins. The lost finals get one line further down.
const WINS = [
  { year: 2025, result: "Champions of India", detail: "Won by 6 runs against Punjab Kings in Ahmedabad" },
  { year: 2026, result: "Champions again", detail: "The cup stays in Bengaluru" },
];

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const ease = (t: number) => t * t * (3 - 2 * t);
/** In over [a,b], out over [c,d]. */
const band = (p: number, a: number, b: number, c: number, d: number) =>
  ease(Math.min(clamp01((p - a) / (b - a)), 1 - clamp01((p - c) / (d - c))));

/**
 * One delivery, bowled by the scroll. The headline and the years are drawn in
 * the 3D scene; the same words are here as real text for everyone else.
 */
export default function Opening() {
  const wrap = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const beats = useRef<(HTMLLIElement | null)[]>([]);
  const [still, setStill] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      return;
    }
    let dead = false;
    let stop = () => {};
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-anek");

    Promise.all([
      import("./ball/delivery"),
      // type drawn to a canvas will not wait for a web font on its own
      document.fonts.load(`600 40px ${family}`, "ಈಸಲ"),
      document.fonts.load(`500 40px ${family}`, "BENGALURU2025"),
      document.fonts.load(`800 40px ${family}`, "EE SALA CUP NAMDE 2025"),
    ])
      .then(([{ createDelivery }]) => {
        const el = wrap.current;
        const cv = canvas.current;
        if (dead || !el || !cv) return;
        const scene = createDelivery(cv, window.innerWidth < 768);
        let quality = 1;
        const fit = () => scene.resize(cv.clientWidth, cv.clientHeight, quality);
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(cv);
        let visible = true;
        const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
        io.observe(el);

        // grab the ball and spin it
        const spin = { x: 0, y: 0, vx: 0, vy: 0, held: false, px: 0, py: 0 };
        const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
        const down = (e: PointerEvent) => {
          spin.held = true;
          spin.px = e.clientX;
          spin.py = e.clientY;
          cv.setPointerCapture(e.pointerId);
        };
        const move = (e: PointerEvent) => {
          if (e.pointerType === "mouse") {
            mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
            mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
          }
          if (!spin.held) return;
          spin.vy = (e.clientX - spin.px) * 0.007;
          spin.vx = (e.clientY - spin.py) * 0.007;
          spin.y += spin.vy;
          spin.x += spin.vx;
          spin.px = e.clientX;
          spin.py = e.clientY;
        };
        const up = () => (spin.held = false);
        cv.addEventListener("pointerdown", down);
        window.addEventListener("pointermove", move);
        cv.addEventListener("pointerup", up);
        cv.addEventListener("pointercancel", up);

        const show = (n: HTMLElement | null, o: number, rise: number) => {
          if (!n) return;
          n.style.opacity = o.toFixed(3);
          n.style.visibility = o < 0.01 ? "hidden" : "visible";
          n.style.transform = `translate3d(0, ${((1 - o) * rise).toFixed(1)}px, 0)`;
        };

        // run through the moments once unseen, so nothing compiles mid-scroll
        for (const at of [0.3, 0.53, 0.7, 0.9, 0])
          scene.render({ p: at, time: 0, intro: at ? 1 : 0, spinX: 0, spinY: 0, mx: 0, my: 0 });

        let raf = 0;
        let p = -1;
        let last = 0;
        let slow = 0;
        const t0 = performance.now();
        const frame = (now: number) => {
          raf = requestAnimationFrame(frame);
          const dt = now - last;
          last = now;
          if (!visible) return;
          // if frames keep arriving late, give up a little sharpness for speed
          if (now - t0 > 2500 && dt < 100) {
            slow += dt > 18 ? 1 : -0.6;
            if (slow < 0) slow = 0;
            if (slow > 20 && quality > 0.76) {
              slow = 0;
              quality = Math.max(0.76, quality - 0.08);
              fit();
            }
          }
          const r = el.getBoundingClientRect();
          const target = clamp01(-r.top / (r.height - window.innerHeight));
          p = p < 0 ? target : p + (target - p) * 0.12;
          if (!spin.held) {
            spin.x += spin.vx;
            spin.y += spin.vy;
            spin.vx *= 0.965;
            spin.vy *= 0.965;
            // the stamp always drifts back round to face you
            spin.x += (Math.round(spin.x / (Math.PI * 2)) * Math.PI * 2 - spin.x) * 0.012;
            spin.y += (Math.round(spin.y / (Math.PI * 2)) * Math.PI * 2 - spin.y) * 0.012;
          }
          mouse.x += (mouse.tx - mouse.x) * 0.05;
          mouse.y += (mouse.ty - mouse.y) * 0.05;
          const started = (now - t0) / 1900;
          scene.render({ p, time: (now - t0) / 1000, intro: started, spinX: spin.x, spinY: spin.y, mx: mouse.x, my: mouse.y });

          cv.dataset.grab = p < 0.1 ? "true" : "false";
          show(intro.current, ease(clamp01(started * 2 - 1.2)) * (1 - ease(clamp01((p - 0.04) / 0.07))), 20);
          show(beats.current[0], band(p, 0.61, 0.65, 0.75, 0.78), 24);
          show(beats.current[1], band(p, 0.79, 0.83, 0.95, 0.99), 24);
        };
        raf = requestAnimationFrame(frame);
        setReady(true);
        stop = () => {
          cancelAnimationFrame(raf);
          ro.disconnect();
          io.disconnect();
          window.removeEventListener("pointermove", move);
          scene.dispose();
        };
      })
      .catch(() => !dead && setStill(true));

    return () => {
      dead = true;
      stop();
    };
  }, []);

  return (
    <section ref={wrap} aria-label="Ee Sala Cup Namde" className={still ? styles.static : styles.film}>
      <div className={styles.stage}>
        {still ? (
          <Image src="/ball.jpg" alt="" fill priority sizes="100vw" className={styles.ballStill} />
        ) : (
          <canvas ref={canvas} data-ready={ready} aria-hidden="true" className={styles.canvas} />
        )}
        <h1 className={still ? styles.stillTitle : "sr-only"}>Ee sala cup namde</h1>
        {!still && (
          <div ref={intro} className={styles.intro}>
            <p>This year, the cup is ours. And the year after that, too.</p>
            <p className={styles.hint}>Spin the ball, then scroll to bowl it.</p>
          </div>
        )}
        <ol className={styles.beats}>
          {WINS.map((f, i) => (
            <li
              key={f.year}
              ref={(n) => {
                beats.current[i] = n;
              }}
            >
              <span className={still ? styles.year : "sr-only"}>{f.year}</span>
              <strong>{f.result}</strong>
              <span>{f.detail}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
