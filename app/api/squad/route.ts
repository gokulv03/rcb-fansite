import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { check } from "@/lib/squad";
import { readSquad, writeSquad } from "@/lib/squad-store";

export const dynamic = "force-dynamic";

/** The squad as it stands. Everyone may read it; the site asks every few seconds during an auction. */
export async function GET() {
  try {
    return NextResponse.json(await readSquad(), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "The squad could not be read" }, { status: 502 });
  }
}

function allowed(req: Request) {
  const key = process.env.SQUAD_KEY;
  const sent = req.headers.get("x-squad-key");
  if (!key || key.length < 16 || !sent) return false;
  const a = Buffer.from(sent);
  const b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Replaces the squad. Only with the key from .env.local. */
export async function PUT(req: Request) {
  if (!allowed(req)) return NextResponse.json({ error: "Wrong key" }, { status: 401 });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Not JSON" }, { status: 400 });
  }
  const squad = check(body);
  if (typeof squad === "string") return NextResponse.json({ error: squad }, { status: 400 });
  try {
    await writeSquad(squad);
  } catch {
    return NextResponse.json({ error: "The database did not answer. Nothing was saved; try again." }, { status: 502 });
  }
  return NextResponse.json(squad);
}
