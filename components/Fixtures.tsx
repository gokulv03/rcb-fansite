"use client";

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

/** Real fixtures from the feed, or an honest line saying there are none yet. */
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

  const quiet = upcoming.length + results.length === 0;

  return (
    <section aria-label="Match Centre" className={s.section}>
      <h2>Fixtures</h2>
      {upcoming.length === 0 && (
        <p className={s.lead}>
          Nothing scheduled yet. New matches will appear here once they are announced.
          {quiet && " Until then, here is how the last one ended."}
        </p>
      )}
      <ul className={s.matches}>
        {upcoming.map((f) => (
          <li key={f.id}>
            <strong>RCB v {f.oppShort}</strong>
            <span>{f.venue}</span>
            <time>{when(f.kickoff)}</time>
          </li>
        ))}
        {(quiet ? [LAST_WIN] : results).map((r) => (
          <li key={r.id}>
            <strong>RCB v {r.oppShort}{quiet && ", 2026 final"}</strong>
            <span>
              {r.rcbScore} and {r.oppScore}
            </span>
            <span>{r.margin}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
