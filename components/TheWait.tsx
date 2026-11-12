import { SEASONS, type Season } from "@/lib/seasons";

const CREAM = "#F5F0E8";
const CRIMSON = "#C8102E";

// Faint film grain — kept very low so the section reads clean and minimal.
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

// Only the seasons RCB came closest to the title: the three lost finals
// plus the two deepest playoff runs. Chronological order is preserved
// because SEASONS is already ordered.
const CLOSE_YEARS = [2009, 2011, 2016, 2021, 2022];
const CLOSE: Season[] = SEASONS.filter((s) => CLOSE_YEARS.includes(s.year));

// Clears the 66px fixed navbar with room to breathe.
const STICK_TOP = 88;

/**
 * Sticky split.
 *
 * The heading locks while the five near-misses scroll past it, then releases
 * on its own at the section end because a sticky element cannot travel
 * outside its parent's box. That is the whole mechanism: no JS, no
 * ScrollTrigger, no pin.
 *
 * Which is also why it cannot jitter under Lenis. Lenis animates the real
 * window scroll position rather than transforming a wrapper, so sticky is
 * resolved natively by the compositor with nothing to keep in sync. A
 * JS-driven pin is what introduces lag here, not what prevents it.
 *
 * Server component on purpose: there is no client state left in this section.
 */
export default function TheWait() {
  return (
    <section
      aria-label="The Wait"
      // Deliberately NOT overflow-hidden. `hidden` establishes a scroll
      // container, which then becomes the sticky containing block and
      // silently disables the sticky child. `clip` contains bleed without
      // creating one.
      className="relative w-full overflow-x-clip"
      style={{ backgroundColor: "#0C0A09" }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: GRAIN,
          backgroundSize: "140px 140px",
          opacity: 0.04,
          mixBlendMode: "screen",
        }}
      />

      <div
        className="relative mx-auto max-w-site px-6 md:px-10"
        style={{
          paddingTop: "min(13vh, 130px)",
          paddingBottom: "min(13vh, 130px)",
        }}
      >
        {/* items-start is load-bearing. The default `stretch` would size the
            left column to the full row height, leaving the sticky child no
            room to travel, and sticky then appears broken for no visible
            reason. */}
        <div className="grid grid-cols-1 items-start gap-14 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)] md:gap-20">
          {/* ── Left: the heading that holds ── */}
          <div
            className="md:sticky md:self-start"
            style={{ top: STICK_TOP }}
          >
            <span
              className="mb-6 inline-block uppercase"
              style={{
                fontFamily: "var(--font-mono), Consolas, monospace",
                fontSize: "0.72rem",
                letterSpacing: "var(--ls-wide)",
                color: "var(--crimson-label)",
              }}
            >
              CH.02 · The Long Wait · 2009-2022
            </span>

            <h2
              className="impact impact-edge-crimson"
              style={{ fontSize: "var(--fs-display)", color: CREAM }}
            >
              So close,{" "}
              <span className="impact-accent" style={{ color: CRIMSON }}>
                so often
              </span>
              .
            </h2>

            <p
              className="mt-6 max-w-[38ch]"
              style={{
                fontFamily: "var(--font-mono), Consolas, monospace",
                fontSize: "0.82rem",
                lineHeight: 1.9,
                color: `${CREAM}8C`,
              }}
            >
              Five times within reach of the cup. Five times it slipped away.
            </p>

            {/* Tally, so the locked column reports progress rather than just
                sitting there while the right side moves. */}
            <div
              className="mt-10 flex items-baseline gap-3"
              style={{ borderTop: "2px solid rgba(245,240,232,0.14)", paddingTop: 18 }}
            >
              <span
                data-nums
                className="impact"
                style={{ fontSize: "2.6rem", color: CRIMSON, lineHeight: 1 }}
              >
                {CLOSE.length}
              </span>
              <span
                className="uppercase"
                style={{
                  fontFamily: "var(--font-mono), Consolas, monospace",
                  fontSize: "0.6rem",
                  letterSpacing: "var(--ls-label)",
                  color: `${CREAM}8C`,
                }}
              >
                near
                <br />
                misses
              </span>
            </div>
          </div>

          {/* ── Right: the near-misses, scrolling past ── */}
          <ol className="flex flex-col">
            {CLOSE.map((s, i) => (
              <li
                key={s.year}
                className="relative"
                style={{
                  // Generous height so the locked heading has real distance to
                  // hold for; too short and the effect never reads.
                  minHeight: "clamp(340px, 52vh, 460px)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  // Ink rule between panels rather than a hairline on every
                  // row, so the column reads as stacked panels not a table.
                  borderTop: i === 0 ? "none" : "3px solid rgba(245,240,232,0.1)",
                  paddingTop: i === 0 ? 0 : "clamp(2rem, 5vw, 3.5rem)",
                  paddingBottom: "clamp(2rem, 5vw, 3.5rem)",
                }}
              >
                {/* tone deepens with each successive disappointment */}
                <div
                  aria-hidden
                  className="tone tone-coarse pointer-events-none absolute inset-0"
                  style={{
                    color: `rgba(224,18,53,${0.1 + i * 0.045})`,
                    WebkitMaskImage:
                      "linear-gradient(to left, #000 0%, transparent 78%)",
                    maskImage:
                      "linear-gradient(to left, #000 0%, transparent 78%)",
                  }}
                />

                <div className="relative">
                  <div className="flex items-baseline gap-5">
                    <span
                      data-nums
                      className="impact impact-edge-crimson"
                      style={{
                        fontSize: "var(--fs-headline)",
                        color: CREAM,
                        lineHeight: 0.85,
                      }}
                    >
                      {s.year}
                    </span>
                    <span
                      className="uppercase"
                      style={{
                        fontFamily: "var(--font-mono), Consolas, monospace",
                        fontSize: "0.72rem",
                        letterSpacing: "var(--ls-label)",
                        color: "var(--crimson-label)",
                      }}
                    >
                      {s.finish}
                    </span>
                  </div>

                  <p
                    className="mt-6 max-w-[48ch]"
                    style={{
                      fontFamily: "var(--font-inter), system-ui, sans-serif",
                      fontSize: "1.02rem",
                      lineHeight: 1.75,
                      color: `${CREAM}BF`,
                    }}
                  >
                    {s.description}
                  </p>

                  <div
                    className="mt-6 uppercase"
                    style={{
                      fontFamily: "var(--font-mono), Consolas, monospace",
                      fontSize: "0.6rem",
                      letterSpacing: "var(--ls-label)",
                      color: `${CREAM}8C`,
                    }}
                  >
                    {s.result} · {i + 1} of {CLOSE.length}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
