import Image from "next/image";
import { LEGENDS } from "@/lib/legends";
import s from "./sections.module.css";

const [KOHLI, ...REST] = LEGENDS;

export default function Legends() {
  return (
    <section aria-label="Hall of Legends">
      <div className={s.portrait}>
        <Image src="/maestro.jpg" alt="Virat Kohli looking up from behind the grille of his helmet" fill sizes="100vw" quality={92} />
        <div className={s.portraitText}>
          <h2>{KOHLI.name}</h2>
          <p>One club since 2008. Number {KOHLI.jersey}.</p>
          <ul>
            {KOHLI.stats.map((x) => (
              <li key={x.label}>
                <b>{x.value}</b> {x.label.toLowerCase()}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ol className={s.legends}>
        {REST.map((l) => (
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
