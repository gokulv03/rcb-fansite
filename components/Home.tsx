import Image from "next/image";
import { SEASONS } from "@/lib/seasons";
import s from "./sections.module.css";

const TITLES = SEASONS.filter((x) => x.champion);

/**
 * The two seasons that ended with the cup. The opening film finishes on the
 * ground, right above this; the copy of it here is for when there is no film.
 */
export default function Home() {
  return (
    <section aria-label="RCB season timeline, 2008 to 2026" className={`${s.section} ${s.seasons}`}>
      <div aria-hidden="true" className={s.light} />
      <div className={s.model}>
        <p aria-hidden="true" className={s.word}>
          champions
        </p>
        <Image
          src="/stadium-cut.webp"
          alt="Scale model of the M. Chinnaswamy Stadium, lit at night"
          width={1402}
          height={1122}
          sizes="(max-width: 900px) 100vw, 1000px"
          quality={92}
        />
      </div>
      <h2>Two in a row</h2>
      <div className={s.titles}>
        {TITLES.map((t) => (
          <article key={t.year}>
            <h3>{t.year}</h3>
            <dl>
              <div>
                <dd>{t.topBatRuns}</dd>
                <dt>
                  runs <span>{t.topBat}</span>
                </dt>
              </div>
              <div>
                <dd>{t.topBowlWkts}</dd>
                <dt>
                  wickets <span>{t.topBowl}</span>
                </dt>
              </div>
            </dl>
          </article>
        ))}
      </div>
      <p className={s.before}>Before that came three lost finals, in 2009, 2011 and 2016.</p>
    </section>
  );
}
