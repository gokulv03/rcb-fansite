import { promises as fs } from "node:fs";
import path from "node:path";
import type { Squad } from "./squad";

// The squad lives in one JSON file. Once the site is online on a host without a
// disk to write to, swap these two functions for a small database; nothing else changes.
const FILE = path.join(process.cwd(), "data", "squad.json");

export async function readSquad(): Promise<Squad> {
  return JSON.parse(await fs.readFile(FILE, "utf8"));
}

export async function writeSquad(s: Squad) {
  const tmp = FILE + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(s, null, 2) + "\n");
  await fs.rename(tmp, FILE);
}
