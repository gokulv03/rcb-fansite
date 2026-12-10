"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { BallPose } from "./ball/scene";
import styles from "./Opening.module.css";

// The opening is for the wins. The lost finals get one line further down.
const WINS = [
  { year: 2025, result: "Champions of India", detail: "Won by 6 runs against Punjab Kings in Ahmedabad" },
  { year: 2026, result: "Champions again", detail: "The cup stays in Bengaluru" },
];

type Frame = BallPose & { p: number };
const TURN = Math.PI * 2;
const FRAMES: Frame[] = [
  { p: 0, x: 0.44, y: 0.02, size: 0.46, rx: 0.5, ry: -0.18, rz: 0.36, light: 0.15, glow: 1 },
  { p: 0.12, x: 0.44, y: 0, size: 0.47, rx: 0.5, ry: 0, rz: 0.34, light: 0.3, glow: 1 },
  // one full turn brings the 2025 stamp round to face you
  { p: 0.36, x: 0.44, y: 0, size: 0.56, rx: 0.56, ry: TURN, rz: 0.06, light: TURN + 0.1, glow: 1.15 },
  { p: 0.48, x: 0.44, y: 0, size: 0.55, rx: 0.58, ry: TURN + 0.15, rz: 0.04, light: TURN + 0.35, glow: 1.15 },
  { p: 0.72, x: 0.44, y: 0, size: 0.56, rx: -0.42, ry: TURN + 1.7, rz: 0.3, light: TURN + 0.7, glow: 1.1 },
  { p: 0.88, x: 0.44, y: 0, size: 0.57, rx: -0.4, ry: TURN + 2, rz: 0.34, light: TURN + 0.95, glow: 1.1 },
  { p: 1, x: 0.44, y: 0.1, size: 0.52, rx: -0.3, ry: TURN + 2.5, rz: 0.4, light: TURN + 1.4, glow: 0.7 },
];
const KEYS = ["x", "y", "size", "rx", "ry", "rz", "light", "glow"] as const;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const ease = (t: number) => t * t * (3 - 2 * t);

function poseAt(p: number): BallPose {
  let i = 0;
  while (i < FRAMES.length - 2 && p > FRAMES[i + 1].p) i++;
  const a = FRAMES[i];
  const b = FRAMES[i + 1];
  const t = ease(clamp01((p - a.p) / (b.p - a.p)));
  const out = {} as BallPose;
  for (const k of KEYS) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}

/** In over [a,b], out over [c,d]. */
const band = (p: number, a: number, b: number, c: number, d: number) =>
  ease(Math.min(clamp01((p - a) / (b - a)), 1 - clamp01((p - c) / (d - c))));

export default function Opening() {
  const wrap = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLDivElement>(null);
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
      import("./ball/scene"),
      // the stamp is drawn to a canvas, which will not wait for a web font
      document.fonts.load(`600 40px ${family}`, "ಈಸಲ"),
      document.fonts.load(`500 40px ${family}`, "BENGALURU2025"),
    ])
      .then(([{ createBall }]) => {
        const el = wrap.current;
        const cv = canvas.current;
        if (dead || !el || !cv) return;
        const ball = createBall(cv, window.innerWidth < 768);
        // right edge of the widest text, so the ball can always keep clear of it
        let textEdge = 0;
        const fit = () => {
          ball.resize(cv.clientWidth, cv.clientHeight);
          textEdge = Math.max(...[title.current, ...beats.current].map((n) => (n ? n.offsetLeft + n.offsetWidth : 0)));
        };
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(cv);
        let visible = true;
        const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
        io.observe(el);

        const show = (n: HTMLElement | null, o: number, rise = 0) => {
          if (!n) return;
          n.style.opacity = o.toFixed(3);
          n.style.visibility = o < 0.01 ? "hidden" : "visible";
          if (rise) n.style.transform = `translate3d(0, ${((1 - o) * rise).toFixed(1)}px, 0)`;
        };

        let raf = 0;
        let p = -1;
        const frame = (now: number) => {
          raf = requestAnimationFrame(frame);
          if (!visible) return;
          const r = el.getBoundingClientRect();
          const target = clamp01(-r.top / (r.height - window.innerHeight));
          // a little weight: the ball settles a moment after the scroll does
          p = p < 0 ? target : p + (target - p) * 0.1;

          const pose = poseAt(p);
          pose.ry += Math.sin(now / 5200) * 0.05;
          pose.light += Math.sin(now / 7000) * 0.12;
          if (cv.clientWidth < 768) {
            pose.x = 0.1;
            pose.y = 0.34;
            pose.size *= 0.82;
          } else {
            const w = cv.clientWidth;
            const radius = pose.size * Math.min(w, cv.clientHeight);
            pose.x = Math.max(pose.x, (textEdge + 32 + radius) / (w / 2) - 1);
          }
          ball.render(pose);

          show(title.current, 1 - ease(clamp01((p - 0.1) / 0.08)), -30);
          show(beats.current[0], band(p, 0.26, 0.32, 0.5, 0.56), 26);
          show(beats.current[1], band(p, 0.62, 0.69, 2, 3), 26);
        };
        raf = requestAnimationFrame(frame);
        setReady(true);
        stop = () => {
          cancelAnimationFrame(raf);
          ro.disconnect();
          io.disconnect();
          ball.dispose();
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
        <div ref={title} className={styles.title}>
          <h1>Ee sala cup namde</h1>
          <p>This year, the cup is ours. And the year after that, too.</p>
        </div>
        <ol className={styles.beats}>
          {WINS.map((f, i) => (
            <li
              key={f.year}
              ref={(n) => {
                beats.current[i] = n;
              }}
            >
              <span className={styles.year}>{f.year}</span>
              <strong>{f.result}</strong>
              <span>{f.detail}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
