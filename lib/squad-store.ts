import { promises as fs } from "node:fs";
import path from "node:path";
import type { Squad } from "./squad";

// Online, the squad lives in a Redis database (Upstash, through its REST API, so
// no extra package). Vercel's Upstash integration names the settings KV_REST_API_*,
// Upstash itself names them UPSTASH_REDIS_REST_*; either works. With neither set
// (on this laptop), it stays in data/squad.json.
const FILE = path.join(process.cwd(), "data", "squad.json");
const KEY = "rcb:squad";
const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

/** Where the squad is kept, for the edit page to say. */
export const storedIn = url && token ? "database" : "file";

async function redis(command: string[]) {
  const r = await fetch(url!, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok || body.error) throw new Error(`Squad database: ${body.error ?? r.status}`);
  return body.result as string | null;
}

const fromFile = async (): Promise<Squad> => JSON.parse(await fs.readFile(FILE, "utf8"));

export async function readSquad(): Promise<Squad> {
  if (storedIn === "file") return fromFile();
  const kept = await redis(["GET", KEY]);
  if (kept) return JSON.parse(kept);
  // a new, empty database starts from the squad in the repository
  const first = await fromFile();
  await redis(["SET", KEY, JSON.stringify(first), "NX"]);
  return JSON.parse((await redis(["GET", KEY]))!);
}

export async function writeSquad(s: Squad) {
  if (storedIn === "database") {
    await redis(["SET", KEY, JSON.stringify(s)]);
    return;
  }
  const tmp = FILE + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(s, null, 2) + "\n");
  await fs.rename(tmp, FILE);
}
