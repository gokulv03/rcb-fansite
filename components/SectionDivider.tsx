// A quiet separator between sections: a hairline that fades at both ends
// with a small crimson diamond at centre, echoing the chant-ticker motif.
// Static and presentational — no client JS needed.
export default function SectionDivider() {
  return (
    <div
      aria-hidden
      className="mx-auto flex max-w-site items-center gap-5 px-6 md:px-10"
      style={{
        paddingTop: "clamp(1.25rem, 3.5vw, 2.5rem)",
        paddingBottom: "clamp(1.25rem, 3.5vw, 2.5rem)",
      }}
    >
      <span
        style={{
          flex: 1,
          height: 1,
          background:
            "linear-gradient(90deg, transparent, rgba(245,240,232,0.16))",
        }}
      />
      <span
        style={{
          color: "#C8102E",
          fontSize: "0.5rem",
          lineHeight: 1,
          opacity: 0.85,
        }}
      >
        ◆
      </span>
      <span
        style={{
          flex: 1,
          height: 1,
          background:
            "linear-gradient(90deg, rgba(245,240,232,0.16), transparent)",
        }}
      />
    </div>
  );
}
