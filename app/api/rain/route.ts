import { NextResponse } from "next/server";

// Open-Meteo needs no key. One question every ten minutes does for everybody.
const URL = "https://api.open-meteo.com/v1/forecast?latitude=12.9788&longitude=77.5996&current=precipitation,weather_code";

export const revalidate = 600;

/** Is it raining at the Chinnaswamy? `raining` is null when nobody can say. */
export async function GET() {
  try {
    const r = await fetch(URL, { next: { revalidate: 600 }, signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error(String(r.status));
    const { current } = await r.json();
    return NextResponse.json({ raining: current.precipitation > 0 || current.weather_code >= 95 });
  } catch {
    return NextResponse.json({ raining: null });
  }
}
