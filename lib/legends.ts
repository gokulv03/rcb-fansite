// RCB career figures are approximate, well-known totals and worth a final
// verify before any public launch.
export interface Legend {
  name: string;
  jersey: string;
  years: string;
  nickname: string;
  stats: { label: string; value: string }[];
}

export const LEGENDS: Legend[] = [
  {
    name: "Virat Kohli",
    jersey: "18",
    years: "2008 to 2026",
    nickname: "King Kohli",
    stats: [
      { label: "Runs", value: "8,000+" },
      { label: "Fifties", value: "55" },
      { label: "Centuries", value: "7" },
    ],
  },
  {
    name: "AB de Villiers",
    jersey: "17",
    years: "2011 to 2021",
    nickname: "Mr. 360",
    stats: [
      { label: "Runs", value: "4,500+" },
      { label: "Strike Rate", value: "158" },
      { label: "Sixes", value: "200+" },
    ],
  },
  {
    name: "Chris Gayle",
    jersey: "333",
    years: "2011 to 2017",
    nickname: "Universe Boss",
    stats: [
      { label: "Runs", value: "3,200+" },
      { label: "Sixes", value: "239" },
      { label: "Highest", value: "175*" },
    ],
  },
  {
    name: "Yuzvendra Chahal",
    jersey: "3",
    years: "2014 to 2021",
    nickname: "The Magician",
    stats: [
      { label: "Wickets", value: "139" },
      { label: "Best", value: "4/25" },
      { label: "Matches", value: "113" },
    ],
  },
  {
    name: "Glenn Maxwell",
    jersey: "32",
    years: "2021 to 2023",
    nickname: "The Big Show",
    stats: [
      { label: "Runs", value: "1,000+" },
      { label: "Strike Rate", value: "167" },
      { label: "Sixes", value: "70+" },
    ],
  },
  {
    name: "Dinesh Karthik",
    jersey: "1",
    years: "2022 to 2024",
    nickname: "The Saviour",
    stats: [
      { label: "Matches", value: "60" },
      { label: "Runs", value: "937" },
      { label: "Fifties", value: "3" },
    ],
  },
];
