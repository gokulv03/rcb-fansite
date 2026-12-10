import styles from "./SquadGrid.module.css";

type Role = "Batter" | "All-rounder" | "Wicketkeeper" | "Bowler";

interface Player {
  name: string;
  role: Role;
  captain?: boolean;
}

// RCB squad for IPL 2026 (post mini-auction, Dec 2025). Core roster.
const SQUAD: Player[] = [
  { name: "Rajat Patidar", role: "Batter", captain: true },
  { name: "Virat Kohli", role: "Batter" },
  { name: "Phil Salt", role: "Wicketkeeper" },
  { name: "Devdutt Padikkal", role: "Batter" },
  { name: "Tim David", role: "Batter" },
  { name: "Krunal Pandya", role: "All-rounder" },
  { name: "Romario Shepherd", role: "All-rounder" },
  { name: "Venkatesh Iyer", role: "All-rounder" },
  { name: "Jacob Bethell", role: "All-rounder" },
  { name: "Jitesh Sharma", role: "Wicketkeeper" },
  { name: "Josh Hazlewood", role: "Bowler" },
  { name: "Bhuvneshwar Kumar", role: "Bowler" },
  { name: "Yash Dayal", role: "Bowler" },
  { name: "Suyash Sharma", role: "Bowler" },
];

const GROUPS: { title: string; role: Role }[] = [
  { title: "Batters", role: "Batter" },
  { title: "Keepers", role: "Wicketkeeper" },
  { title: "All-rounders", role: "All-rounder" },
  { title: "Bowlers", role: "Bowler" },
];

/**
 * The squad set like a selection poster: one run of names per role, as large
 * as the screen allows, on the green of the outfield.
 */
export default function SquadGrid() {
  return (
    <section aria-label="Current Squad" className={styles.wrap}>
      <h2 className={styles.heading}>The 2026 squad</h2>
      {GROUPS.map((g) => (
        <div key={g.role} className={styles.group}>
          <h3>{g.title}</h3>
          <ul>
            {SQUAD.filter((p) => p.role === g.role).map((p) => (
              <li key={p.name}>
                {p.name}
                {p.captain && <small>captain</small>}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
