import Image from "next/image";
import { readSquad } from "@/lib/squad-store";
import SquadList from "./SquadList";
import s from "./sections.module.css";

export default async function Squad() {
  const squad = await readSquad();
  return (
    <section aria-label="Current Squad" className={s.team}>
      <div aria-hidden="true" className={s.light} />
      <div className={s.teamPhoto}>
        <Image src="/redgold.jpg" alt="Virat Kohli walking out in red and gold, bat in hand, under an evening sky" fill sizes="(max-width: 900px) 100vw, 60vw" quality={92} />
      </div>
      <p aria-hidden="true" className={s.word}>
        bengaluru
      </p>
      <div className={s.teamText}>
        <h2>The squad</h2>
        <SquadList first={squad} />
      </div>
    </section>
  );
}
