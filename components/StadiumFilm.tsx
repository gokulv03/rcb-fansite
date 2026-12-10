"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { SEASONS } from "@/lib/seasons";
import styles from "./StadiumFilm.module.css";

const WAIT = SEASONS.filter((s) => !s.champion);
const WAIT_FROM = 0.2;
const WAIT_TO = 0.64;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Fades in over [a,b], holds, fades out over [c,d]. */
const band = (p: number, a: number, b: number, c: number, d: number) =>
  Math.min(clamp01((p - a) / (b - a)), 1 - clamp01((p - c) / (d - c)));

/**
 * The opening: one continuous shot through a miniature Chinnaswamy.
 * Scroll is the playhead. Text is real DOM over the canvas, and the full
 * list of seasons is in the document for anyone who never sees the canvas.
 */
export default function StadiumFilm() {
  const wrap = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const wait = useRef<HTMLDivElement>(null);
  const won = useRef<HTMLDivElement>(null);
  const turn = useRef<HTMLDivElement>(null);
  const ticks = useRef<HTMLOListElement>(null);
  const [idx, setIdx] = useState(0);
  const [still, setStill] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      return;
    }
    let dead = false;
    let stop = () => {};

    import("./stadium/scene")
      .then(({ createStadium }) => {
        const el = wrap.current;
        const cv = canvas.current;
        if (dead || !el || !cv) return;
        const stage = createStadium(cv, window.innerWidth < 768);

        const fit = () => stage.resize(cv.clientWidth, cv.clientHeight);
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(cv);

        let visible = true;
        const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
        io.observe(el);

        const show = (r: React.RefObject<HTMLDivElement>, o: number) => {
          if (!r.current) return;
          r.current.style.opacity = String(o);
          r.current.style.visibility = o < 0.01 ? "hidden" : "visible";
        };

        let raf = 0;
        let last = -1;
        let mood = WAIT[0].mood;
        const t0 = performance.now();
        const frame = (now: number) => {
          raf = requestAnimationFrame(frame);
          if (!visible) return;
          const r = el.getBoundingClientRect();
          const p = clamp01(-r.top / (r.height - window.innerHeight));

          const i = Math.min(WAIT.length - 1, Math.floor(clamp01((p - WAIT_FROM) / (WAIT_TO - WAIT_FROM)) * WAIT.length));
          if (i !== last) {
            last = i;
            setIdx(i);
          }
          mood += (WAIT[i].mood - mood) * 0.08;
          stage.update({ p, mood, time: (now - t0) / 1000 });

          show(title, 1 - clamp01((p - 0.05) / 0.06));
          show(wait, band(p, 0.17, 0.2, 0.64, 0.66));
          show(turn, band(p, 0.675, 0.69, 0.72, 0.735));
          show(won, clamp01((p - 0.8) / 0.04));
        };
        raf = requestAnimationFrame(frame);
        setReady(true);

        stop = () => {
          cancelAnimationFrame(raf);
          ro.disconnect();
          io.disconnect();
          stage.dispose();
        };
      })
      // No WebGL: the photograph of the model carries the opening instead.
      .catch(() => !dead && setStill(true));

    return () => {
      dead = true;
      stop();
    };
  }, []);

  const s = WAIT[idx];
  const lostFinal = s.stage === "final";

  return (
    <section ref={wrap} aria-label="Ee Sala Cup Namde" className={still ? styles.still : styles.film}>
      <div className={styles.stage}>
        {still ? (
          <Image src="/stadium.png" alt="" fill priority sizes="100vw" className={styles.photo} />
        ) : (
          <canvas ref={canvas} className={styles.canvas} data-ready={ready} aria-hidden="true" />
        )}

        <div ref={title} className={styles.title}>
          <h1>
            Ee sala
            <br />
            cup namde
          </h1>
          <p>
            This year, the cup is ours. Bengaluru said it for seventeen seasons before it was true.
          </p>
        </div>

        {!still && (
          <>
            <div ref={wait} className={styles.wait} aria-hidden="true" data-lost={lostFinal}>
              <div className={styles.year}>{s.year}</div>
              <div className={styles.line}>
                <strong>{lostFinal ? "Lost the final" : `Finished ${s.finish}`}</strong>
                <p>{s.description}</p>
              </div>
              <ol ref={ticks} className={styles.ticks}>
                {WAIT.map((w, i) => (
                  <li key={w.year} data-on={i <= idx} data-final={w.stage === "final"} />
                ))}
              </ol>
            </div>
            <div ref={turn} className={styles.turn} aria-hidden="true">2025</div>
            <div ref={won} className={styles.won}>
              <p className={styles.kannada} lang="kn">ಈ ಸಲ ಕಪ್ ನಮ್ದೇ</p>
              <h2>Namde.</h2>
              <p>Champions in 2025. Champions again in 2026.</p>
            </div>
          </>
        )}
      </div>

      <ol className={still ? styles.list : "sr-only"}>
        {SEASONS.map((x) => (
          <li key={x.year}>
            <b>{x.year}</b> {x.champion ? "Champions" : x.finish}. {x.description}
          </li>
        ))}
      </ol>
    </section>
  );
}
