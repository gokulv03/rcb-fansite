import Image from "next/image";
import { SEASONS } from "@/lib/seasons";
import s from "./sections.module.css";

const TITLES = SEASONS.filter((x) => x.champion);

/** The ground, and the two seasons that ended with the cup. */
export default function Home() {
  return (
    <section aria-label="RCB season timeline, 2008 to 2026" className={s.section}>
      <div className={s.model}>
        <Image
          src="/stadium.png"
          alt="Scale model of the M. Chinnaswamy Stadium, lit at night"
          width={1402}
          height={1122}
          sizes="(max-width: 900px) 100vw, 900px"
          quality={92}
        />
      </div>
      <h2 className={s.center}>Two in a row</h2>
      <div className={s.titles}>
        {TITLES.map((t) => (
          <article key={t.year}>
            <h3>{t.year}</h3>
            <dl>
              <div>
                <dt>Most runs</dt>
                <dd>{t.topBat}</dd>
                <dd>{t.topBatRuns}</dd>
              </div>
              <div>
                <dt>Most wickets</dt>
                <dd>{t.topBowl}</dd>
                <dd>{t.topBowlWkts}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
      <p className={s.before}>Before that came three lost finals, in 2009, 2011 and 2016.</p>
    </section>
  );
}
