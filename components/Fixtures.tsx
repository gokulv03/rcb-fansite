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

  return (
    <section aria-label="Match Centre" className={`${s.section} ${upcoming.length + results.length === 0 ? s.slim : ""}`}>
      <h2>Fixtures</h2>
      {upcoming.length === 0 && (
        <p className={s.lead}>No matches scheduled at the moment. The next ones will appear here as soon as they are announced.</p>
      )}
      <ul className={s.matches}>
        {upcoming.map((f) => (
          <li key={f.id}>
            <strong>RCB v {f.oppShort}</strong>
            <span>{f.venue}</span>
            <time>{when(f.kickoff)}</time>
          </li>
        ))}
        {results.map((r) => (
          <li key={r.id}>
            <strong>RCB v {r.oppShort}</strong>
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
