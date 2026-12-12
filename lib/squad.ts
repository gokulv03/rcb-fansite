export const ROLES = ["Batter", "Wicketkeeper", "All-rounder", "Bowler"] as const;
export type Role = (typeof ROLES)[number];
export const STATUSES = ["retained", "bought", "released"] as const;
export type Status = (typeof STATUSES)[number];

export interface Player {
  name: string;
  role: Role;
  status: Status;
  captain?: boolean;
  overseas?: boolean;
  /** what RCB paid at the auction, in crore */
  price?: number;
  /** when the player was bought, so the site can mark the newest */
  at?: string;
}

export interface Squad {
  season: number;
  /** what RCB took into the auction: purse in crore, and how many places were open */
  auction: { date: string; place: string; purse: number; slots: number; overseas: number };
  updated: string;
  players: Player[];
}

/** The players on the team now, signings first (newest first), then the rest in the order kept. */
export function onTeam(s: Squad) {
  const bought = s.players.filter((p) => p.status === "bought").sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""));
  return [...bought, ...s.players.filter((p) => p.status === "retained")];
}

/** What is left to spend and fill after the signings so far. */
export function left(s: Squad) {
  const bought = s.players.filter((p) => p.status === "bought");
  const spent = bought.reduce((t, p) => t + (p.price ?? 0), 0);
  return {
    purse: Math.max(0, Math.round((s.auction.purse - spent) * 100) / 100),
    slots: Math.max(0, s.auction.slots - bought.length),
    overseas: Math.max(0, s.auction.overseas - bought.filter((p) => p.overseas).length),
  };
}

export const crore = (n: number) => `₹${n.toFixed(2).replace(/\.?0+$/, "")} cr`;

/** Checks a squad sent to the server; returns it cleaned up, or a reason it was refused. */
export function check(x: unknown): Squad | string {
  if (!x || typeof x !== "object") return "not a squad";
  const s = x as Squad;
  if (!Number.isInteger(s.season)) return "season missing";
  const a = s.auction;
  if (!a || typeof a.date !== "string" || typeof a.place !== "string" || !(a.purse >= 0) || !(a.slots >= 0) || !(a.overseas >= 0)) return "auction details missing";
  if (!Array.isArray(s.players) || s.players.length > 60) return "players missing";
  const names = new Set<string>();
  const players: Player[] = [];
  for (const p of s.players) {
    const name = typeof p?.name === "string" ? p.name.trim().slice(0, 60) : "";
    if (!name) return "a player has no name";
    if (names.has(name.toLowerCase())) return `${name} is listed twice`;
    names.add(name.toLowerCase());
    if (!ROLES.includes(p.role)) return `${name} has no role`;
    if (!STATUSES.includes(p.status)) return `${name} has no status`;
    if (p.price !== undefined && !(typeof p.price === "number" && p.price >= 0 && p.price < 100)) return `${name}'s price is not a number of crore`;
    players.push({
      name,
      role: p.role,
      status: p.status,
      ...(p.captain ? { captain: true } : {}),
      ...(p.overseas ? { overseas: true } : {}),
      ...(p.status === "bought" && p.price !== undefined ? { price: p.price } : {}),
      ...(p.status === "bought" ? { at: typeof p.at === "string" ? p.at : new Date().toISOString() } : {}),
    });
  }
  return { season: s.season, auction: { date: a.date, place: a.place, purse: a.purse, slots: a.slots, overseas: a.overseas }, updated: new Date().toISOString(), players };
}
