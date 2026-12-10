import { SEASONS } from "@/lib/seasons";
import styles from "./TitleSeasons.module.css";

const TITLES = SEASONS.filter((s) => s.champion);

/** The two winning seasons, side by side, each filling half the screen. */
export default function TitleSeasons() {
  return (
    <section aria-label="RCB season timeline, 2008 to 2026" className={styles.wrap}>
      <h2 className="sr-only">The title seasons</h2>
      {TITLES.map((s) => (
        <article key={s.year} className={styles.half}>
          <h3 className={styles.year}>{s.year}</h3>
          <p className={styles.story}>{s.description}</p>
          <dl className={styles.facts}>
            <div>
              <dt>{s.topBat}</dt>
              <dd data-nums>{s.topBatRuns} runs</dd>
            </div>
            <div>
              <dt>{s.topBowl}</dt>
              <dd data-nums>{s.topBowlWkts} wickets</dd>
            </div>
          </dl>
        </article>
      ))}
    </section>
  );
}
