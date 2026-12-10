"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { BallPose } from "./ball/scene";
import styles from "./Opening.module.css";

// RCB's four IPL finals.
const FINALS = [
  { year: 2009, result: "Lost by 6 runs", where: "Deccan Chargers, Johannesburg" },
  { year: 2011, result: "Lost by 58 runs", where: "Chennai Super Kings, Chennai" },
  { year: 2016, result: "Lost by 8 runs", where: "Sunrisers Hyderabad, at home in Bengaluru" },
  { year: 2025, result: "Won by 6 runs", where: "Punjab Kings, Ahmedabad" },
];

type Frame = BallPose & { p: number };
const TURN = Math.PI * 2;
// The room dims with each defeat, then comes back up for 2025.
const FRAMES: Frame[] = [
  { p: 0, x: 0.44, y: 0.02, size: 0.46, rx: 0.5, ry: -0.18, rz: 0.36, light: 0.15, glow: 1 },
  { p: 0.12, x: 0.44, y: 0, size: 0.48, rx: 0.42, ry: 0.15, rz: 0.4, light: 0.35, glow: 0.95 },
  { p: 0.235, x: 0.46, y: 0, size: 0.6, rx: -0.42, ry: 1.7, rz: 0.3, light: 0.7, glow: 0.85 },
  { p: 0.385, x: 0.46, y: 0.02, size: 0.64, rx: -0.12, ry: 3.1, rz: 0.5, light: 1.9, glow: 0.58 },
  { p: 0.535, x: 0.52, y: 0, size: 0.6, rx: 0.55, ry: 4.75, rz: -0.35, light: 2.75, glow: 0.46 },
  { p: 0.68, x: 0.42, y: 0, size: 0.56, rx: 0.56, ry: TURN, rz: 0.06, light: TURN + 0.1, glow: 1.12 },
  { p: 0.8, x: 0.4, y: 0, size: 0.54, rx: 0.58, ry: TURN + 0.25, rz: 0.02, light: TURN + 0.4, glow: 1.12 },
  { p: 1, x: 0.4, y: 0, size: 0.54, rx: 0.58, ry: TURN + 0.5, rz: 0, light: TURN + 0.6, glow: 1 },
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
  const photo = useRef<HTMLDivElement>(null);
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
        const fit = () => ball.resize(cv.clientWidth, cv.clientHeight);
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
          }
          const reveal = ease(clamp01((p - 0.82) / 0.1));
          if (reveal < 1) ball.render(pose);

          show(title.current, 1 - ease(clamp01((p - 0.06) / 0.06)), -30);
          FINALS.forEach((_, i) => {
            const c = 0.235 + i * 0.15;
            const hold = i === 3 ? 0.07 : 0;
            show(beats.current[i], band(p, c - 0.07, c - 0.03, c + 0.035 + hold, c + 0.07 + hold), 26);
          });
          if (photo.current) {
            show(photo.current, reveal);
            photo.current.style.setProperty("--zoom", (1.14 - 0.14 * ease(clamp01((p - 0.82) / 0.18))).toFixed(4));
          }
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
          <p>This year, the cup is ours. It took eighteen seasons and four finals to be true.</p>
        </div>
        <ol className={styles.beats}>
          {FINALS.map((f, i) => (
            <li
              key={f.year}
              ref={(n) => {
                beats.current[i] = n;
              }}
            >
              <span className={styles.year}>{f.year}</span>
              <strong>{f.result}</strong>
              <span>{f.where}</span>
            </li>
          ))}
        </ol>
        <div ref={photo} className={styles.photo}>
          <Image src="/hero.jpg" alt="A night match seen from the stands, the ground full and lit" fill sizes="100vw" quality={90} />
          <p>Champions of India, 2025 and 2026.</p>
        </div>
      </div>
    </section>
  );
}
