// RCB IPL season-by-season narrative data, 2008–2026.
// Stats are best-effort historical figures (RCB top run-scorer and top
// wicket-taker for that season). Marquee numbers (Kohli 973 in 2016,
// Gayle 733 in 2012, Harshal 32 in 2021, du Plessis 730 in 2023,
// Kohli 741 in 2024) are real records; a few supporting figures are
// approximate and worth verifying before any public launch.
// 2025 is RCB's first-ever IPL title; 2026 is the back-to-back defense.

export interface Season {
  year: number;
  description: string;
  matches: number;
  topBat: string;
  topBatRuns: number;
  topBowl: string;
  topBowlWkts: number;
  // mood: 0 = bottom-of-table heartbreak, 1 = title-chasing glory
  mood: number;
  // true for the seasons RCB lifted the trophy
  champion?: boolean;
  // final league table position, e.g. "7th", "Runners-up"
  finish?: string;
  // how the campaign ended — drives the Wait dial's colour coding
  stage?: "final" | "playoff" | "league";
  // short result label for the same campaign, e.g. "Eliminator"
  result?: string;
}

export const SEASONS: Season[] = [
  {
    year: 2008,
    description:
      "A stumbling debut. The batting-heavy gamble misfired and Bangalore finished near the foot of the table.",
    matches: 14,
    topBat: "Rahul Dravid",
    topBatRuns: 371,
    topBowl: "Zaheer Khan",
    topBowlWkts: 11,
    mood: 0.15,
    finish: "7th",
    stage: "league",
    result: "League stage",
  },
  {
    year: 2009,
    description:
      "Redemption in South Africa. From the bottom to the final, falling only to the Deccan Chargers.",
    matches: 16,
    topBat: "Jacques Kallis",
    topBatRuns: 361,
    topBowl: "Anil Kumble",
    topBowlWkts: 21,
    mood: 0.78,
    finish: "Runners-up",
    stage: "final",
    result: "Final",
  },
  {
    year: 2010,
    description:
      "A semi-final run. A young Kohli emerging as the engine slowly began to warm.",
    matches: 16,
    topBat: "Virat Kohli",
    topBatRuns: 307,
    topBowl: "Anil Kumble",
    topBowlWkts: 17,
    mood: 0.58,
    finish: "3rd",
    stage: "playoff",
    result: "Semi-final",
  },
  {
    year: 2011,
    description:
      "The Gayle storm arrived. Another final, another heartbreak against Chennai.",
    matches: 16,
    topBat: "Chris Gayle",
    topBatRuns: 608,
    topBowl: "Sreenath Aravind",
    topBowlWkts: 21,
    mood: 0.8,
    finish: "Runners-up",
    stage: "final",
    result: "Final",
  },
  {
    year: 2012,
    description:
      "Gayle's fireworks lit up the league, but the team stalled in mid-table.",
    matches: 16,
    topBat: "Chris Gayle",
    topBatRuns: 733,
    topBowl: "Vinay Kumar",
    topBowlWkts: 16,
    mood: 0.42,
    finish: "5th",
    stage: "league",
    result: "League stage",
  },
  {
    year: 2013,
    description:
      "Gayle's 175 not out, the highest score in T20 history, yet still no trophy.",
    matches: 16,
    topBat: "Chris Gayle",
    topBatRuns: 708,
    topBowl: "Jaydev Unadkat",
    topBowlWkts: 14,
    mood: 0.42,
    finish: "5th",
    stage: "league",
    result: "League stage",
  },
  {
    year: 2014,
    description:
      "A forgettable year. The middle order crumbled once too often.",
    matches: 14,
    topBat: "Virat Kohli",
    topBatRuns: 359,
    topBowl: "Yuzvendra Chahal",
    topBowlWkts: 12,
    mood: 0.2,
    finish: "7th",
    stage: "league",
    result: "League stage",
  },
  {
    year: 2015,
    description:
      "Back in the playoffs with Kohli and de Villiers in full flow.",
    matches: 16,
    topBat: "Virat Kohli",
    topBatRuns: 505,
    topBowl: "Yuzvendra Chahal",
    topBowlWkts: 23,
    mood: 0.6,
    finish: "3rd",
    stage: "playoff",
    result: "Eliminator",
  },
  {
    year: 2016,
    description:
      "The greatest what if. Kohli's 973 runs, AB's genius, and a final lost to Hyderabad.",
    matches: 16,
    topBat: "Virat Kohli",
    topBatRuns: 973,
    topBowl: "Yuzvendra Chahal",
    topBowlWkts: 21,
    mood: 0.85,
    finish: "Runners-up",
    stage: "final",
    result: "Final",
  },
  {
    year: 2017,
    description:
      "The collapse. Bowled out for 49 on one infamous night, a season to forget.",
    matches: 14,
    topBat: "Virat Kohli",
    topBatRuns: 308,
    topBowl: "Yuzvendra Chahal",
    topBowlWkts: 12,
    mood: 0.1,
    finish: "8th",
    stage: "league",
    result: "League stage",
  },
  {
    year: 2018,
    description:
      "Kohli and AB dazzled, but the bowling let the side down again.",
    matches: 14,
    topBat: "Virat Kohli",
    topBatRuns: 530,
    topBowl: "Umesh Yadav",
    topBowlWkts: 20,
    mood: 0.35,
    finish: "6th",
    stage: "league",
    result: "League stage",
  },
  {
    year: 2019,
    description:
      "Zero from six. The worst possible start left no way back.",
    matches: 14,
    topBat: "Virat Kohli",
    topBatRuns: 464,
    topBowl: "Yuzvendra Chahal",
    topBowlWkts: 18,
    mood: 0.12,
    finish: "8th",
    stage: "league",
    result: "League stage",
  },
  {
    year: 2020,
    description:
      "Back in the playoffs after years away. Hope rekindled in the desert.",
    matches: 15,
    topBat: "Devdutt Padikkal",
    topBatRuns: 473,
    topBowl: "Yuzvendra Chahal",
    topBowlWkts: 21,
    mood: 0.6,
    finish: "4th",
    stage: "playoff",
    result: "Eliminator",
  },
  {
    year: 2021,
    description:
      "A strong campaign undone in the Eliminator. Maxwell reborn in red and gold.",
    matches: 15,
    topBat: "Glenn Maxwell",
    topBatRuns: 513,
    topBowl: "Harshal Patel",
    topBowlWkts: 32,
    mood: 0.65,
    finish: "3rd",
    stage: "playoff",
    result: "Eliminator",
  },
  {
    year: 2022,
    description:
      "One step from the final, until Rajasthan ended the dream in the Qualifier.",
    matches: 16,
    topBat: "Faf du Plessis",
    topBatRuns: 468,
    topBowl: "Wanindu Hasaranga",
    topBowlWkts: 26,
    mood: 0.62,
    finish: "4th",
    stage: "playoff",
    result: "Qualifier 2",
  },
  {
    year: 2023,
    description:
      "Heartbreak on the final ball of the final game, edged out on net run rate.",
    matches: 14,
    topBat: "Faf du Plessis",
    topBatRuns: 730,
    topBowl: "Mohammed Siraj",
    topBowlWkts: 19,
    mood: 0.3,
    finish: "6th",
    stage: "league",
    result: "League stage",
  },
  {
    year: 2024,
    description:
      "The great escape. Six straight wins to sneak in before falling in the Eliminator.",
    matches: 15,
    topBat: "Virat Kohli",
    topBatRuns: 741,
    topBowl: "Yash Dayal",
    topBowlWkts: 15,
    mood: 0.55,
    finish: "4th",
    stage: "playoff",
    result: "Eliminator",
  },
  {
    year: 2025,
    description:
      "The wait ends. Eighteen years of heartbreak erased as RCB are crowned champions of India at last.",
    matches: 16,
    topBat: "Virat Kohli",
    topBatRuns: 657,
    topBowl: "Josh Hazlewood",
    topBowlWkts: 22,
    mood: 1,
    champion: true,
  },
  {
    year: 2026,
    description:
      "Back to back. No longer the nearly men, Bengaluru defends the crown and the dynasty begins.",
    matches: 16,
    topBat: "Virat Kohli",
    topBatRuns: 675,
    topBowl: "Bhuvneshwar Kumar",
    topBowlWkts: 28,
    mood: 1,
    champion: true,
  },
];

// Deep red (low mood) to white-hot (high mood) interpolation for the mood bar.
const DEEP_RED = { r: 0x5a, g: 0x0a, b: 0x0a }; // #5A0A0A
const MID_RED = { r: 0xc8, g: 0x10, b: 0x2e }; // #C8102E (brand crimson)
const GOLD = { r: 0xf5, g: 0xf0, b: 0xe8 }; // paper white (name kept for the lerp below)

function lerp(a: number, b: number, t: number) {
  return Math.round(a + (b - a) * t);
}

export function moodColor(mood: number): string {
  const t = Math.max(0, Math.min(1, mood));
  // Two-stage ramp: deep red -> brand red -> gold so the brand color
  // anchors the middle of the scale.
  if (t < 0.5) {
    const k = t / 0.5;
    return `rgb(${lerp(DEEP_RED.r, MID_RED.r, k)}, ${lerp(
      DEEP_RED.g,
      MID_RED.g,
      k
    )}, ${lerp(DEEP_RED.b, MID_RED.b, k)})`;
  }
  const k = (t - 0.5) / 0.5;
  return `rgb(${lerp(MID_RED.r, GOLD.r, k)}, ${lerp(
    MID_RED.g,
    GOLD.g,
    k
  )}, ${lerp(MID_RED.b, GOLD.b, k)})`;
}
