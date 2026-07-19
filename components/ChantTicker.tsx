"use client";

const RED = "#C8102E";
const BRONZE = "#C8102E";
const CREAM = "#F5F0E8";

const CHANTS = [
  "Ee Sala Cup Namdu",
  "Namdu Aayitu",
  "Champions 2025",
  "Back to Back 2026",
  "Namma RCB",
];

// One run of the chant line; rendered twice for a seamless -50% loop.
function Run() {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", padding: "15px 0" }}>
      {CHANTS.map((c, i) => (
        <span
          key={i}
          className="impact impact-lean"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 26,
            padding: "0 26px",
            fontSize: "clamp(1.4rem, 3vw, 2.1rem)",
            // alternating shout: the stand trades the chant back and forth
            color: i % 2 === 0 ? CREAM : RED,
            whiteSpace: "nowrap",
          }}
        >
          {c}
          <span
            style={{
              color: i % 2 === 0 ? RED : BRONZE,
              fontSize: "0.5em",
              transform: "skewX(7deg)",
            }}
          >
            ✦
          </span>
        </span>
      ))}
    </span>
  );
}

export default function ChantTicker() {
  return (
    <div
      aria-hidden
      className="relative w-full overflow-hidden"
      style={{
        background: "#0B0908",
        borderTop: "3px solid var(--rcb-ink)",
        borderBottom: "3px solid var(--rcb-ink)",
        whiteSpace: "nowrap",
      }}
    >
      {/* motion streaks under the chant, so the band reads as travelling */}
      <div
        className="speed-linear pointer-events-none absolute inset-0 z-0"
        style={{ color: "rgba(224,18,53,0.35)" }}
      />
      <div
        className="chant-track relative z-10"
        style={{ display: "inline-flex" }}
      >
        <Run />
        <Run />
      </div>
    </div>
  );
}
