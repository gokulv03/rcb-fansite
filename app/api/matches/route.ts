import { NextResponse } from "next/server";

// Cache upstream responses for 5 minutes so we stay well within the free
// 100-requests/day quota even with many visitors.
const REVALIDATE_SECONDS = 300;
const BASE = "https://api.cricapi.com/v1";

interface CricScore {
  r?: number;
  w?: number;
  o?: number;
  inning?: string;
}
interface CricTeamInfo {
  name?: string;
  shortname?: string;
}
interface CricMatch {
  id: string;
  name: string;
  matchType?: string;
  status?: string;
  venue?: string;
  date?: string;
  dateTimeGMT?: string;
  teams?: string[];
  teamInfo?: CricTeamInfo[];
  score?: CricScore[];
  matchStarted?: boolean;
  matchEnded?: boolean;
}

// A team counts as RCB whether the feed calls them Bangalore or Bengaluru.
function isRCB(name = "") {
  const n = name.toLowerCase();
  return n.includes("royal challengers") || n.includes("bangalore") || n.includes("bengaluru");
}

function shortFor(match: CricMatch, wantRCB: boolean): string {
  const info = match.teamInfo ?? [];
  const found = info.find((t) => isRCB(t.name) === wantRCB);
  if (found?.shortname) return found.shortname;
  // fall back to the teams array
  const team = (match.teams ?? []).find((t) => isRCB(t) === wantRCB) ?? "";
  return team.split(" ").map((w) => w[0]).join("").slice(0, 3).toUpperCase() || "TBD";
}

function scoreLine(match: CricMatch, wantRCB: boolean): string {
  // Cricket score entries have an inning label like "Royal Challengers Inning".
  const s = (match.score ?? []).find((x) => isRCB(x.inning ?? "") === wantRCB);
  if (!s || s.r == null) return "";
  return `${s.r}/${s.w ?? 0}${s.o != null ? ` (${s.o})` : ""}`;
}

export async function GET(request: Request) {
  const debug = new URL(request.url).searchParams.get("debug") === "1";
  const key = process.env.CRICKET_API_KEY?.trim();
  if (!key) {
    // No key configured — tell the client to use its built-in demo schedule.
    return NextResponse.json({ source: "fallback", reason: "no_api_key" });
  }

  try {
    const res = await fetch(`${BASE}/matches?apikey=${key}&offset=0`, {
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) {
      return NextResponse.json({ source: "fallback", reason: `upstream_${res.status}` });
    }
    const json = await res.json();

    // cricapi returns HTTP 200 even for auth/quota errors — check its status.
    if (json?.status && json.status !== "success") {
      return NextResponse.json({
        source: "fallback",
        reason: "upstream_error",
        detail: json.reason ?? json.message ?? "unknown",
      });
    }

    const all: CricMatch[] = Array.isArray(json?.data) ? json.data : [];

    if (debug) {
      return NextResponse.json({
        upstreamStatus: json?.status ?? "unknown",
        totalMatches: all.length,
        quota: json?.info ?? null,
        sampleTeams: all.slice(0, 12).map((m) => m.teams ?? m.name),
      });
    }

    // Only matches involving RCB, sorted by time.
    const rcbMatches = all
      .filter((m) => (m.teams ?? []).some((t) => isRCB(t)))
      .filter((m) => m.dateTimeGMT)
      .sort(
        (a, b) =>
          new Date(a.dateTimeGMT!).getTime() - new Date(b.dateTimeGMT!).getTime()
      );

    if (rcbMatches.length === 0) {
      return NextResponse.json({ source: "fallback", reason: "no_rcb_fixtures" });
    }

    const now = Date.now();

    const toFixture = (m: CricMatch) => ({
      id: m.id,
      oppShort: shortFor(m, false),
      home: (m.venue ?? "").toLowerCase().includes("bengaluru") ||
        (m.venue ?? "").toLowerCase().includes("bangalore") ||
        (m.venue ?? "").toLowerCase().includes("chinnaswamy"),
      venue: m.venue ?? "",
      kickoff: new Date(m.dateTimeGMT!).getTime(),
      tournament: m.name?.split(",")[0] ?? "Live",
      live: !!m.matchStarted && !m.matchEnded,
      status: m.status ?? "",
    });

    const upcoming = rcbMatches
      .filter((m) => new Date(m.dateTimeGMT!).getTime() >= now - 4 * 3_600_000)
      .slice(0, 3)
      .map(toFixture);

    const results = rcbMatches
      .filter((m) => m.matchEnded)
      .reverse()
      .slice(0, 3)
      .map((m) => ({
        id: m.id,
        oppShort: shortFor(m, false),
        venue: (m.venue ?? "").split(",")[0],
        rcbScore: scoreLine(m, true),
        oppScore: scoreLine(m, false),
        won: (m.status ?? "").toLowerCase().includes("royal challengers") ||
          (m.status ?? "").toLowerCase().includes("bengaluru") ||
          (m.status ?? "").toLowerCase().includes("bangalore"),
        margin: m.status ?? "",
      }));

    // The featured card needs an upcoming match. If RCB have none scheduled
    // (off-season), let the client show its demo schedule instead.
    if (upcoming.length === 0) {
      return NextResponse.json({ source: "fallback", reason: "no_upcoming_rcb" });
    }

    return NextResponse.json({
      source: "live",
      next: upcoming[0] ?? null,
      upcoming,
      results,
    });
  } catch {
    return NextResponse.json({ source: "fallback", reason: "fetch_error" });
  }
}
