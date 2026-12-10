"use client";

import { useEffect, useRef, useState } from "react";
import { LEGENDS } from "@/lib/legends";
import { band, runFilm, show } from "@/lib/film";
import f from "./Legends.module.css";
import s from "./sections.module.css";

// in, hold, out, as shares of the scroll. The scene keeps the same time.
const MOMENTS = [
  {
    name: "Chris Gayle",
    line: "175 not out off 66 balls, against Pune Warriors in 2013. Nobody has hit more sixes in an IPL innings.",
    total: "17",
    unit: "sixes",
    when: [0.012, 0.05, 0.235, 0.265],
  },
  {
    name: "AB de Villiers",
    line: "Mr. 360. Eleven seasons, 4,491 runs, and nowhere safe to put a fielder.",
    total: "360",
    unit: "degrees",
    when: [0.285, 0.32, 0.475, 0.505],
  },
  {
    name: "Yuzvendra Chahal",
    line: "You play for the leg break. It was the googly. No one has taken more wickets for RCB.",
    total: "139",
    unit: "wickets",
    when: [0.535, 0.57, 0.715, 0.745],
  },
  {
    name: "Virat Kohli",
    line: "The most runs anyone has made in an IPL season.",
    total: "973",
    unit: "runs in 2016",
    when: [0.775, 0.81, 0.965, 0.995],
  },
];

export default function Legends() {
  const film = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const counts = useRef<(HTMLSpanElement | null)[]>([]);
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
    const pause = () => new Promise((r) => setTimeout(r, 60));

    const build = async () => {
      const [{ createMoments, sixesAt, degreesAt, wicketsAt, runsAt }] = await Promise.all([
        import("./ball/moments"),
        document.fonts.load(`800 40px ${family}`, "18"),
      ]);
      const el = film.current;
      const cv = canvas.current;
      if (dead || !el || !cv) return;
      const scene = await createMoments(cv, window.innerWidth < 768);
      if (dead) return scene.dispose();
      stop = scene.dispose;
      // a frame from each act, one at a time, so nothing compiles mid-scroll
      scene.resize(cv.clientWidth, cv.clientHeight);
      await scene.warm();
      for (const p of [0.15, 0.4, 0.66, 0.72, 0.9]) {
        await pause();
        if (dead) return;
        scene.render({ p, time: 0, mx: 0, my: 0 });
      }

      const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
      const move = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
      };
      window.addEventListener("pointermove", move);
      const t0 = performance.now();
      const count = [
        (p: number) => Math.floor(sixesAt(p) + 0.001),
        (p: number) => Math.round(degreesAt(p)),
        (p: number) => Math.floor(wicketsAt(p) + 0.001),
        (p: number) => Math.round(runsAt(p)),
      ];
      const halt = runFilm(el, cv, scene, (p, now) => {
        mouse.x += (mouse.tx - mouse.x) * 0.04;
        mouse.y += (mouse.ty - mouse.y) * 0.04;
        scene.render({ p, time: (now - t0) / 1000, mx: mouse.x, my: mouse.y });
        MOMENTS.forEach((m, i) => {
          const [a, b, c, d] = m.when;
          show(items.current[i], band(p, a, b, c, d), 24);
          const n = counts.current[i];
          const v = String(count[i](p));
          if (n && n.textContent !== v) n.textContent = v;
        });
      });
      setReady(true);
      stop = () => {
        halt();
        window.removeEventListener("pointermove", move);
        scene.dispose();
      };
    };

    // Setting up costs the graphics card a busy second, so spend it while the
    // reader is holding still; or at the latest, when the film is close.
    let begun = false;
    let scrolled = performance.now();
    const onScroll = () => (scrolled = performance.now());
    const begin = () => {
      if (begun) return;
      begun = true;
      near.disconnect();
      clearInterval(quiet);
      window.removeEventListener("scroll", onScroll);
      build().catch(() => !dead && setStill(true));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const t = performance.now();
    const quiet = setInterval(() => {
      const now = performance.now();
      if (now - t > 2600 && now - scrolled > 500) begin();
    }, 150);
    const near = new IntersectionObserver(([e]) => e.isIntersecting && begin(), { rootMargin: "120% 0px" });
    if (film.current) near.observe(film.current);

    return () => {
      dead = true;
      near.disconnect();
      clearInterval(quiet);
      window.removeEventListener("scroll", onScroll);
      stop();
    };
  }, []);

  return (
    <section aria-label="Hall of Legends">
      <h2 className="sr-only">Legends</h2>
      <div ref={film} className={still ? f.static : f.film}>
        <div className={f.stage}>
          {!still && <canvas ref={canvas} data-ready={ready} aria-hidden="true" className={f.canvas} />}
          <ol className={f.moments}>
            {MOMENTS.map((m, i) => (
              <li
                key={m.name}
                ref={(n) => {
                  items.current[i] = n;
                }}
              >
                <div>
                  <h3>{m.name}</h3>
                  <p>
                    {m.line}
                    {!still && i === 3 && " Here is a light for every one of them."}
                  </p>
                </div>
                <p className={f.count}>
                  <span className="sr-only">{m.total}</span>
                  <span
                    aria-hidden="true"
                    ref={(n) => {
                      counts.current[i] = n;
                    }}
                  >
                    {m.total}
                  </span>
                  <small>{m.unit}</small>
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <ol className={s.legends} aria-label="Career figures for RCB">
        {LEGENDS.map((l) => (
          <li key={l.name}>
            <span className={s.jersey}>{l.jersey}</span>
            <h3>{l.name}</h3>
            <p>
              {l.nickname}
              <br />
              {l.years}
            </p>
            <ul>
              {l.stats.map((x) => (
                <li key={x.label}>
                  <b>{x.value}</b>
                  {x.label}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}
