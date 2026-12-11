"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import s from "./sections.module.css";

interface Fixture {
  id: string;
  oppShort: string;
  venue: string;
  kickoff: number;
}
interface Result {
  id: string;
  oppShort: string;
  rcbScore: string;
  oppScore: string;
  margin: string;
}

// Shown while the feed is quiet, so the off-season still has something to say.
const LAST_WIN: Result = {
  id: "final-2026",
  oppShort: "GT",
  rcbScore: "161/5",
  oppScore: "155/8",
  margin: "Won by 5 wickets, Kohli 75 not out",
};

const when = (ts: number) =>
  new Date(ts).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

/** Days, hours and minutes to go, once the page is running in a browser. */
function Countdown({ to }: { to: number }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, to - now) / 60_000;
  const parts: [number, string][] = [
    [Math.floor(left / 1440), "days"],
    [Math.floor(left / 60) % 24, "hours"],
    [Math.floor(left) % 60, "minutes"],
  ];
  if (!now) return null;
  if (!left) return <p className={s.live}>On now</p>;
  return (
    <dl className={s.count}>
      {parts.map(([n, unit]) => (
        <div key={unit}>
          <dd>{String(n).padStart(2, "0")}</dd>
          <dt>{unit}</dt>
        </div>
      ))}
    </dl>
  );
}

/** The next match and a countdown to it, or how the last one ended. */
export default function Fixtures() {
  const [upcoming, setUpcoming] = useState<Fixture[]>([]);
  const [results, setResults] = useState<Result[]>([]);

  useEffect(() => {
    let gone = false;
    fetch("/api/matches")
      .then((r) => r.json())
      .then((d) => {
        if (gone || d.source !== "live") return;
        setUpcoming(d.upcoming ?? []);
        setResults(d.results ?? []);
      })
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, []);

  const [next, ...later] = upcoming;
  const last = results[0] ?? LAST_WIN;
  const rest = next ? results : results.slice(1);

  return (
    <section aria-label="Match Centre" className={`${s.section} ${s.fixtures}`}>
      <div aria-hidden="true" className={s.light} />
      <p aria-hidden="true" className={s.word}>
        {next ? next.oppShort.toLowerCase() : "final"}
      </p>
      <div className={s.ground}>
        <Image src="/widget/ground.webp" alt="" width={1400} height={1087} sizes="(max-width: 767px) 110vw, 56vw" />
      </div>
      <div className={s.match}>
        <h2>{next ? "Next match" : "Fixtures"}</h2>
        {next ? (
          <>
            <p className={s.versus}>RCB v {next.oppShort}</p>
            <p className={s.lead}>
              {when(next.kickoff)}, {next.venue}
            </p>
            <Countdown to={next.kickoff} />
          </>
        ) : (
          <>
            <p className={s.lead}>Nothing scheduled yet. New matches appear here with a countdown. Until then, here is how the last one ended.</p>
            <dl className={s.score}>
              <div>
                <dt>RCB</dt>
                <dd>{last.rcbScore}</dd>
              </div>
              <div>
                <dt>{last.oppShort}</dt>
                <dd>{last.oppScore}</dd>
              </div>
            </dl>
            <p className={s.lead}>
              {last === LAST_WIN && "2026 final. "}
              {last.margin}
            </p>
          </>
        )}
      </div>
      {later.length + rest.length > 0 && (
        <ul className={s.matches}>
          {later.map((f) => (
            <li key={f.id}>
              <strong>RCB v {f.oppShort}</strong>
              <span>{f.venue}</span>
              <time>{when(f.kickoff)}</time>
            </li>
          ))}
          {rest.map((r) => (
            <li key={r.id}>
              <strong>RCB v {r.oppShort}</strong>
              <span>
                {r.rcbScore} and {r.oppScore}
              </span>
              <span>{r.margin}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
