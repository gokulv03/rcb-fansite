"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { launch } from "./stage/launch";
import { band, ease, runFilm, show } from "@/lib/film";
import { pitch } from "@/lib/pitch";
import { BOWLED, CLIMB, DIVE, diveFrom, diveInto } from "./ball/counts";
import styles from "./Opening.module.css";

// The opening is for the wins. The lost finals get one line further down.
const WINS = [
  { year: 2025, result: "Champions of India", detail: "Won by 6 runs against Punjab Kings in Ahmedabad" },
  { year: 2026, result: "Champions again", detail: "Beat Gujarat Titans by 5 wickets, Kohli 75 not out" },
];

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const step = (n: number, a: number, b: number) => ease(clamp01((n - a) / (b - a)));
/** Where the middle of the pitch is in the picture of the ground, from its top left. */
const PITCH = [0.505, 0.435];
/** And how far it is from there to the rope, as a share of the width. */
const FIELD = 0.193;

/**
 * One delivery, bowled by the scroll, and where the ball goes after it: up
 * through the seasons and down into the ground. The headline and the years are
 * drawn in the 3D scene; the same words are here as real text for everyone
 * else. The ground itself is part of the page, behind the 3D, and the sky
 * clears to show it, so there is no join between the film and what follows.
 *
 * The ground then stays up, with the lights down, while `children` scroll over
 * it, and at the end the camera goes down into it. The legends are in there.
 */
export default function Opening({ children }: { children: React.ReactNode }) {
  const wrap = useRef<HTMLElement>(null);
  const reel = useRef<HTMLDivElement>(null);
  const over = useRef<HTMLDivElement>(null);
  const tail = useRef<HTMLDivElement>(null);
  const dive = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const beats = useRef<(HTMLLIElement | null)[]>([]);
  const home = useRef<HTMLDivElement>(null);
  const ground = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const ember = useRef<HTMLElement>(null);
  const word = useRef<HTMLParagraphElement>(null);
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
        const land: [number, number] = [0, 0];
        const measure = () => {
          const g = ground.current;
          const box = g?.parentElement;
          if (!g || !box) return;
          land[0] = ((g.offsetLeft + g.offsetWidth * PITCH[0]) / box.offsetWidth) * 2 - 1;
          land[1] = 1 - ((g.offsetTop + g.offsetHeight * PITCH[1]) / box.offsetHeight) * 2;
          pitch.x = land[0];
          pitch.y = land[1];
          pitch.r = (g.offsetWidth * FIELD) / box.offsetHeight;
          dive.current!.style.transformOrigin = `${(land[0] + 1) * 50}% ${(1 - land[1]) * 50}%`;
        };
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        ro.observe(ground.current!);
        begin = () => {
          if (dead) return;
          const t0 = performance.now();
          // the opening plays out in its own time, or four times as fast once you start to scroll
          let clock = 0;
          let tick = t0;
          let down = 0;
          let done = false;
          const after = () => {
            const H = window.innerHeight;
            const text = over.current!.firstElementChild!.getBoundingClientRect();
            const t = clamp01(-tail.current!.getBoundingClientRect().top / (H * DIVE));
            down += (t - down) * 0.12;
            const { far, at } = diveFrom(down, pitch.r, window.innerWidth / H < 0.85);
            // the lights go down for the words, and come back up for the way in
            const read = step(text.top + H, H * 0.95, H * 0.5) * step(text.bottom, H * 0.1, H * 0.5);
            const gone = diveInto(at);
            const d = dive.current!;
            d.style.visibility = gone > 0.995 ? "hidden" : "visible";
            d.style.opacity = (1 - 0.86 * read).toFixed(3);
            d.style.transform = `scale(${((far / at) * (1 - 0.1 * read)).toFixed(4)})`;
            word.current!.style.opacity = Math.max(0.004, (1 - read) * (1 - step(down, 0, 0.25))).toFixed(3);
            glow.current!.style.opacity = ((1 - 0.35 * read) * (1 - gone)).toFixed(3);
          };
          halt = runFilm(el, (all, now) => {
            // the film is over: nothing left to draw in 3D
            const over = all > 0.9997;
            if (over && done) return after();
            cv.style.visibility = over ? "hidden" : "visible";
            done = over;
            const p = Math.min(1, all / BOWLED);
            const c = clamp01((all - BOWLED) / (1 - BOWLED));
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
            // a stalled frame (shaders warming up, a busy tab) must not skip the name: count at most 1/30 s per frame
            clock += Math.min(now - tick, 34) * (all > 0.002 && clock < 3200 ? 4 : 1);
            tick = now;
            const started = clock / 1000;
            film.send({ shot: { p: all, time: (now - t0) / 1000, intro: started, spinX: spin.x, spinY: spin.y, mx: mouse.x, my: mouse.y, land } });

            cv.dataset.grab = p < 0.1 ? "true" : "false";
            show(intro.current, ease(clamp01((started - 2.6) / 0.6)) * (1 - ease(clamp01((p - 0.04) / 0.07))), 20);
            show(beats.current[0], band(p, 0.61, 0.65, 0.75, 0.78), 24);
            show(beats.current[1], band(p, 0.79, 0.83, 0.95, 0.99), 24);
            show(beats.current[2], band(c, 0.15, 0.2, 0.47, 0.52), 24);

            // the ground comes up from below as the camera tips over to look for it
            const h = home.current!;
            const g = ground.current!;
            // there from early on, below the frame, so the picture is drawn before it is needed
            h.style.visibility = c > 0.02 ? "visible" : "hidden";
            if (c <= 0.02) return;
            const rise = step(c, CLIMB.top - 0.01, CLIMB.home);
            const near = step(c, CLIMB.top, CLIMB.land);
            const lit = step(c, CLIMB.land - 0.002, CLIMB.land + 0.035);
            g.style.transform = `translate3d(0, ${((1 - rise) * 92).toFixed(2)}vh, 0) scale(${(0.34 + 0.66 * near).toFixed(4)})`;
            g.style.opacity = (0.5 + 0.5 * lit).toFixed(3);
            // never quite nothing, or the browser puts off drawing them until the moment they show
            glow.current!.style.opacity = Math.max(0.004, 0.45 * rise + 0.55 * lit).toFixed(3);
            word.current!.style.opacity = Math.max(0.004, lit).toFixed(3);
            ember.current!.style.opacity = step(c, CLIMB.land, 1).toFixed(3);
            down = 0;
            dive.current!.style.visibility = "visible";
            dive.current!.style.opacity = "1";
            dive.current!.style.transform = "none";
          }, reel.current!);
          cv.dataset.ready = "true";
        };
        stop = () => {
          halt();
          ro.disconnect();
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
    <section ref={wrap} aria-label="Ee Sala Cup Namdu" data-live={!still} className={still ? styles.static : styles.film} style={{ "--dive": DIVE } as React.CSSProperties}>
      <div ref={reel} className={styles.reel} />
      <div className={styles.stage}>
        {!still && (
          <div ref={home} className={styles.home}>
            <div ref={glow} aria-hidden="true" className={styles.light} />
            <p ref={word} aria-hidden="true" className={styles.word}>
              champions
            </p>
            <div ref={dive} className={styles.dive}>
              <div ref={ground} className={styles.ground}>
                <i ref={ember} />
                <Image src="/stadium-cut.webp" alt="Scale model of the M. Chinnaswamy Stadium, lit at night" width={1402} height={1122} sizes="1000px" quality={92} loading="eager" />
              </div>
            </div>
          </div>
        )}
        {still ? (
          <Image src="/ball.jpg" alt="" fill priority sizes="100vw" className={styles.ballStill} />
        ) : (
          <div ref={holder} />
        )}
        <h1 className={still ? styles.stillTitle : "sr-only"}>Ee sala cup namdu</h1>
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
          {!still && (
            <li
              ref={(n) => {
                beats.current[2] = n;
              }}
            >
              <strong>Eighteen seasons in the making</strong>
              <span>From 2008 to the first cup, and one more to keep it</span>
            </li>
          )}
        </ol>
      </div>
      <div ref={over} className={styles.over}>
        {children}
      </div>
      {!still && <div ref={tail} className={styles.tail} />}
    </section>
  );
}
