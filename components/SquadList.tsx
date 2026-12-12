"use client";

import { useEffect, useRef, useState } from "react";
import { crore, left, onTeam, type Squad } from "@/lib/squad";
import s from "./sections.module.css";

const day = (iso: string) => new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** The squad, kept up to date: it asks again every 20 seconds while it is on screen. */
export default function SquadList({ first }: { first: Squad }) {
  const [squad, setSquad] = useState(first);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const box = useRef<HTMLDivElement>(null);
  const known = useRef(new Set(first.players.filter((p) => p.status === "bought").map((p) => p.name)));

  useEffect(() => {
    let seen = false;
    let timer = 0;
    const ask = async () => {
      if (!seen || document.hidden) return;
      try {
        const r = await fetch("/api/squad", { cache: "no-store" });
        if (!r.ok) return;
        const next: Squad = await r.json();
        const arrived = next.players.filter((p) => p.status === "bought" && !known.current.has(p.name)).map((p) => p.name);
        arrived.forEach((n) => known.current.add(n));
        if (arrived.length) setFresh(new Set(arrived));
        setSquad(next);
      } catch {}
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen) ask();
    }, { rootMargin: "50% 0px" });
    io.observe(box.current!);
    timer = window.setInterval(ask, 20000);
    const back = () => !document.hidden && ask();
    document.addEventListener("visibilitychange", back);
    return () => {
      io.disconnect();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", back);
    };
  }, []);

  const team = onTeam(squad);
  const rest = left(squad);
  const done = new Date(squad.auction.date + "T23:59:59") < new Date();
  const bought = team.filter((p) => p.status === "bought").length;

  return (
    <div ref={box}>
      <p className={s.ledger} aria-live="polite">
        <span>IPL {squad.season}</span>
        <span>{bought ? `${bought} signed at the auction` : done ? "Auction done" : `Auction ${day(squad.auction.date)}, ${squad.auction.place}`}</span>
        <span>{crore(rest.purse)} left</span>
        <span>
          {rest.slots} {rest.slots === 1 ? "place" : "places"} open{rest.overseas ? `, ${rest.overseas} overseas` : ""}
        </span>
      </p>
      <ol className={s.squad}>
        {team.map((p) => (
          <li key={p.name} data-new={p.status === "bought" || undefined} data-fresh={fresh.has(p.name) || undefined}>
            <strong>{p.name}</strong>
            <span data-role={p.role}>
              {p.captain ? "Captain" : p.role}
              {p.status === "bought" && <em>{p.price !== undefined ? `New, ${crore(p.price)}` : "New"}</em>}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
