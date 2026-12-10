import Image from "next/image";
import { SQUAD, type Role } from "@/lib/squad";
import s from "./sections.module.css";

const GROUPS: [string, Role][] = [
  ["Batters", "Batter"],
  ["Wicketkeepers", "Wicketkeeper"],
  ["All-rounders", "All-rounder"],
  ["Bowlers", "Bowler"],
];

export default function Squad() {
  return (
    <section aria-label="Current Squad" className={s.team}>
      <div className={s.teamPhoto}>
        <Image src="/redgold.jpg" alt="Virat Kohli walking out in red and gold, bat in hand, under an evening sky" fill sizes="(max-width: 900px) 100vw, 44vw" quality={92} />
      </div>
      <div className={s.teamText}>
        <h2>The squad</h2>
        <div className={s.squad}>
        {GROUPS.map(([title, role]) => (
          <div key={role}>
            <h3>{title}</h3>
            <ul>
              {SQUAD.filter((p) => p.role === role).map((p) => (
                <li key={p.name}>
                  {p.name}
                  {p.captain && <small>Captain</small>}
                </li>
              ))}
            </ul>
          </div>
        ))}
        </div>
      </div>
    </section>
  );
}
