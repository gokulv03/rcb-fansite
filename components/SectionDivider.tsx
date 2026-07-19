// The gutter between panels. Manga pages are divided by angled negative
// space, not centred hairlines, so this is a slashed crimson cut.
//
// The cut varies per instance on purpose. Repeating one identical angle
// down a long page turns the device into wallpaper; an inker changes the
// slash to suit the panels either side of it. Pass `cut` to choose.
// Static and presentational — no client JS needed.

type Cut = "fall" | "rise" | "steep" | "shallow" | "split";

// Each entry is [crimson polygon, echo polygon]. The echo is the lighter
// second stroke that trails an inked gutter where the pen lifted.
const CUTS: Record<Cut, [string, string]> = {
  // left high, right low — the default fall
  fall: [
    "polygon(0 46%, 100% 22%, 100% 30%, 0 54%)",
    "polygon(0 66%, 100% 42%, 100% 44.5%, 0 68.5%)",
  ],
  // mirrored, so consecutive gutters lean against each other
  rise: [
    "polygon(0 22%, 100% 46%, 100% 54%, 0 30%)",
    "polygon(0 42%, 100% 66%, 100% 68.5%, 0 44.5%)",
  ],
  // a hard diagonal for the loudest transitions
  steep: [
    "polygon(0 62%, 100% 8%, 100% 20%, 0 74%)",
    "polygon(0 84%, 100% 30%, 100% 33%, 0 87%)",
  ],
  // nearly level, for moments that shouldn't shout
  shallow: [
    "polygon(0 44%, 100% 36%, 100% 42%, 0 50%)",
    "polygon(0 62%, 100% 54%, 100% 56%, 0 64%)",
  ],
  // a gutter interrupted mid-page, like a panel breaking the margin
  split: [
    "polygon(0 44%, 44% 30%, 44% 40%, 0 54%, 56% 34%, 100% 20%, 100% 30%, 56% 44%)",
    "polygon(0 66%, 44% 52%, 44% 55%, 0 69%)",
  ],
};

export default function SectionDivider({ cut = "fall" }: { cut?: Cut }) {
  const [crimson, echo] = CUTS[cut];

  return (
    <div
      aria-hidden
      className="relative w-full overflow-hidden"
      style={{ height: "clamp(2.5rem, 5vw, 4.5rem)" }}
    >
      <div
        className="absolute inset-0"
        style={{
          background: "var(--ani-crimson)",
          clipPath: crimson,
          opacity: 0.9,
        }}
      />
      <div
        className="absolute inset-0"
        style={{ background: "rgba(245,240,232,0.22)", clipPath: echo }}
      />
    </div>
  );
}
