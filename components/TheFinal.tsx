import ImpactReveal from "./ImpactReveal";

const CREAM = "#F5F0E8";
const CRIMSON = "#C8102E";

/**
 * The splash page.
 *
 * Deliberately carries no recap: The Wait immediately above already lists
 * the lost finals, and the season timeline immediately below already
 * carries the 2025 figures. An earlier version of this section restated
 * both and read as filler between the two sections it was copying.
 *
 * What is left is the one beat neither neighbour has: the moment itself,
 * full bleed and loud. A splash lands because it is sudden, so anything
 * that explains it before it hits is working against it.
 */
export default function TheFinal() {
  return (
    <section
      aria-label="The Final"
      className="relative w-full overflow-hidden"
      style={{
        backgroundColor: "#0C0A09",
        borderTop: "4px solid #0C0A09",
        borderBottom: "4px solid #0C0A09",
      }}
    >
      <ImpactReveal flash shake>
        <div
          className="relative flex flex-col items-center justify-center px-6 text-center"
          style={{
            minHeight: "clamp(420px, 62vh, 660px)",
            background:
              "radial-gradient(120% 130% at 50% 44%, #2E0B12 0%, #16090C 52%, #0C0A09 100%)",
          }}
        >
          {/* burst converging on the word */}
          <div
            className="speed-radial pointer-events-none absolute inset-0"
            style={
              {
                "--burst-x": "50%",
                "--burst-y": "44%",
                color: "rgba(224,18,53,0.5)",
              } as React.CSSProperties
            }
            aria-hidden="true"
          />
          <div
            className="tone tone-fine tone-fade pointer-events-none absolute inset-x-0 bottom-0 h-2/3"
            style={{ color: "rgba(224,18,53,0.45)" }}
            aria-hidden="true"
          />

          <div className="relative">
            <span
              className="impact impact-edge block"
              style={{
                fontSize: "clamp(3.2rem, 14vw, 11rem)",
                color: CREAM,
              }}
            >
              Champions
            </span>
            {/* The year is set as impact type rather than a small label, so
                it reads as part of the moment instead of a caption on it. */}
            <span
              data-nums
              className="impact impact-edge impact-lean block"
              style={{
                fontSize: "clamp(2.6rem, 11vw, 8.5rem)",
                color: CRIMSON,
                marginTop: "-0.06em",
              }}
            >
              2025
            </span>
            <span
              className="mt-6 block"
              style={{
                fontFamily: "var(--font-kannada), sans-serif",
                fontSize: "clamp(1rem, 2.4vw, 1.5rem)",
                fontWeight: 700,
                letterSpacing: "0.06em",
                color: "rgba(245,240,232,0.72)",
              }}
              aria-label="Ee Sala Cup Namde"
            >
              ಈ ಸಲ ಕಪ್ ನಮ್ದೇ
            </span>
          </div>
        </div>
      </ImpactReveal>
    </section>
  );
}
