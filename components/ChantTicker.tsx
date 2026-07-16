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
          className="font-playfair"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 30,
            padding: "0 30px",
            fontStyle: "italic",
            fontWeight: 700,
            fontSize: "clamp(1.2rem, 2.6vw, 1.75rem)",
            color: CREAM,
            whiteSpace: "nowrap",
          }}
        >
          {c}
          <span style={{ color: i % 2 === 0 ? RED : BRONZE, fontStyle: "normal", fontSize: "0.75em" }}>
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
        borderTop: "1px solid rgba(245,240,232,0.1)",
        borderBottom: "1px solid rgba(245,240,232,0.1)",
        whiteSpace: "nowrap",
      }}
    >
      <div className="chant-track" style={{ display: "inline-flex" }}>
        <Run />
        <Run />
      </div>
    </div>
  );
}
