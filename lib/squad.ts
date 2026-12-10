export type Role = "Batter" | "All-rounder" | "Wicketkeeper" | "Bowler";

export interface Player {
  name: string;
  role: Role;
  captain?: boolean;
}

// RCB squad for IPL 2026 (post mini-auction, Dec 2025). Core roster.
export const SQUAD: Player[] = [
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
