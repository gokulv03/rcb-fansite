"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { launch } from "./stage/launch";
import { band, ease, runFilm, show } from "@/lib/film";
import styles from "./Opening.module.css";

// The opening is for the wins. The lost finals get one line further down.
const WINS = [
  { year: 2025, result: "Champions of India", detail: "Won by 6 runs against Punjab Kings in Ahmedabad" },
  { year: 2026, result: "Champions again", detail: "Beat Gujarat Titans by 5 wickets, Kohli 75 not out" },
];

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
/**
 * One delivery, bowled by the scroll. The headline and the years are drawn in
 * the 3D scene; the same words are here as real text for everyone else.
 */
export default function Opening() {
  const wrap = useRef<HTMLElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const beats = useRef<(HTMLLIElement | null)[]>([]);
  const [still, setStill] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      return;
    }
    let dead = false;
    let stop = () => {};
    let begin = () => {};

    launch(holder.current!, styles.canvas, { kind: "delivery", small: window.innerWidth < 768 }, (n) => ("ready" in n ? begin() : !dead && setStill(true)))
      .then((film) => {
        const el = wrap.current;
        const cv = film.canvas;
        if (dead || !el) return film.close();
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

        let halt = () => {};
        begin = () => {
          if (dead) return;
          const t0 = performance.now();
          halt = runFilm(el, (p, now) => {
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
            film.send({ shot: { p, time: (now - t0) / 1000, intro: started, spinX: spin.x, spinY: spin.y, mx: mouse.x, my: mouse.y } });

            cv.dataset.grab = p < 0.1 ? "true" : "false";
            show(intro.current, ease(clamp01(started * 2 - 1.2)) * (1 - ease(clamp01((p - 0.04) / 0.07))), 20);
            show(beats.current[0], band(p, 0.61, 0.65, 0.75, 0.78), 24);
            show(beats.current[1], band(p, 0.79, 0.83, 0.95, 0.99), 24);
          });
          cv.dataset.ready = "true";
        };
        stop = () => {
          halt();
          window.removeEventListener("pointermove", move);
          film.close();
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
          <div ref={holder} />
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
