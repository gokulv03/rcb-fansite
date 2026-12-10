// RCB figures only, IPL, checked against Wikipedia's "List of Royal Challengers
// Bengaluru records" (updated to the end of May 2026).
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
    years: "Since 2008",
    nickname: "King Kohli",
    stats: [
      { label: "Runs", value: "9,336" },
      { label: "Fifties", value: "68" },
      { label: "Centuries", value: "9" },
    ],
  },
  {
    name: "AB de Villiers",
    jersey: "17",
    years: "2011 to 2021",
    nickname: "Mr. 360",
    stats: [
      { label: "Runs", value: "4,491" },
      { label: "Strike rate", value: "158.6" },
      { label: "Sixes", value: "238" },
    ],
  },
  {
    name: "Chris Gayle",
    jersey: "333",
    years: "2011 to 2017",
    nickname: "Universe Boss",
    stats: [
      { label: "Runs", value: "3,163" },
      { label: "Sixes", value: "239" },
      { label: "Centuries", value: "5" },
    ],
  },
  {
    name: "Yuzvendra Chahal",
    jersey: "3",
    years: "2014 to 2021",
    nickname: "The Magician",
    stats: [
      { label: "Wickets", value: "139" },
      { label: "Matches", value: "113" },
      { label: "Catches", value: "24" },
    ],
  },
  {
    name: "Glenn Maxwell",
    jersey: "32",
    years: "2021 to 2024",
    nickname: "The Big Show",
    stats: [
      { label: "Runs", value: "1,266" },
      { label: "Strike rate", value: "159.2" },
      { label: "Fifties", value: "12" },
    ],
  },
  {
    name: "Dinesh Karthik",
    jersey: "19",
    years: "2015, then 2022 to 2024",
    nickname: "The Saviour",
    stats: [
      { label: "Matches", value: "60" },
      { label: "Runs", value: "937" },
      { label: "Strike rate", value: "163" },
    ],
  },
];
