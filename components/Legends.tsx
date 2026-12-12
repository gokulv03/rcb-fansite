"use client";

import { useEffect, useRef, useState } from "react";
import { LEGENDS } from "@/lib/legends";
import { DIVE, degreesAt, diveFrom, diveInto, runsAt, sixesAt, wicketsAt } from "./ball/counts";
import { launch, whenQuiet } from "./stage/launch";
import { pitch } from "@/lib/pitch";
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
  const view = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const counts = useRef<(HTMLSpanElement | null)[]>([]);
  const [still, setStill] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      return;
    }
    let dead = false;
    let stop = () => {};

    const build = async (urgent: boolean) => {
      const el = film.current!;
      let begin = () => {};
      const reel = await launch(holder.current!, f.canvas, { kind: "moments", small: window.innerWidth < 768 }, (n) => ("ready" in n ? begin() : !dead && setStill(true)), urgent);
      if (dead) return reel.close();

      const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
      const move = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
      };
      window.addEventListener("pointermove", move);
      const count = [
        (p: number) => Math.floor(sixesAt(p) + 0.001),
        (p: number) => Math.round(degreesAt(p)),
        (p: number) => Math.floor(wicketsAt(p) + 0.001),
        (p: number) => Math.round(runsAt(p)),
      ];
      let halt = () => {};
      begin = () => {
        if (dead) return;
        const t0 = performance.now();
        halt = runFilm(el, (all, now) => {
          // first the way down into the ground, then the film
          const H = window.innerHeight;
          const y = all * (el.offsetHeight / H - 1);
          const dive = Math.min(1, y / DIVE);
          const p = Math.max(0, (y - DIVE) / (el.offsetHeight / H - 1 - DIVE));
          const seen = diveInto(diveFrom(dive, pitch.r, window.innerWidth / H < 0.85).at);
          view.current!.style.opacity = seen.toFixed(3);
          view.current!.style.setProperty("--foot", band(dive, 0.7, 1, 2, 3).toFixed(3));
          view.current!.style.visibility = seen < 0.004 ? "hidden" : "visible";
          mouse.x += (mouse.tx - mouse.x) * 0.04;
          mouse.y += (mouse.ty - mouse.y) * 0.04;
          reel.send({ shot: { p, time: (now - t0) / 1000, mx: mouse.x, my: mouse.y, dive, pitch: [pitch.x, pitch.y, pitch.r] } });
          MOMENTS.forEach((m, i) => {
            const [a, b, c, d] = m.when;
            show(items.current[i], band(p, a, b, c, d), 24);
            const n = counts.current[i];
            const v = String(count[i](p));
            if (n && n.textContent !== v) n.textContent = v;
          });
        });
        reel.canvas.dataset.ready = "true";
      };
      stop = () => {
        halt();
        window.removeEventListener("pointermove", move);
        reel.close();
      };
    };

    // It takes the graphics card a busy second to set up, so spend that while the
    // reader is holding still; or at the latest, when the film is close.
    const calm = whenQuiet(film.current!, 1500, "120% 0px", (close) => void build(close).catch(() => !dead && setStill(true)));
    return () => {
      dead = true;
      calm();
      stop();
    };
  }, []);

  return (
    <section aria-label="Hall of Legends" data-live={!still} className={still ? undefined : f.live} style={{ "--dive": DIVE } as React.CSSProperties}>
      <h2 className="sr-only">Legends</h2>
      <div ref={film} className={still ? f.static : f.film}>
        <div className={f.stage}>
          {!still && (
            <div ref={view} className={f.view}>
              <div ref={holder} />
            </div>
          )}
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
