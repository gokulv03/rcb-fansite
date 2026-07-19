"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import EmberCanvas from "./EmberCanvas";

// "Ee Sala Cup Namde" in Kannada. Runs down the edge where a manga page
// would set vertical kana, in the language the Chinnaswamy stands sing.
const CHANT_KANNADA = "ಈ ಸಲ ಕಪ್ ನಮ್ದೇ";

// Anime title cards land, they don't drift. Hard deceleration, no float.
const SLAM = [0.12, 0.9, 0.2, 1] as const;

export default function Hero() {
  const reduce = useReducedMotion();

  return (
    <>
      <EmberCanvas />

      <section
        className="relative flex min-h-[100dvh] flex-col justify-center overflow-hidden select-none"
        style={{ backgroundColor: "#0A0908" }}
      >
        {/* Hero photo, pushed toward cel art: crushed blacks, hot reds */}
        <Image
          src="/hero.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          style={{
            objectFit: "cover",
            objectPosition: "center",
            zIndex: 0,
            filter: "contrast(1.3) saturate(1.45) brightness(0.82)",
          }}
        />

        {/* Scrim, weighted left so the type side stays legible */}
        <div
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            background:
              "linear-gradient(100deg, rgba(10,9,8,0.94) 0%, rgba(10,9,8,0.82) 38%, rgba(10,9,8,0.42) 68%, rgba(10,9,8,0.66) 100%)",
          }}
        />

        {/* Speed-line burst behind the title. Focal point sits on the
            headline, so the lines read as force coming off the words. */}
        <div
          className="speed-radial pointer-events-none absolute inset-0 z-[2]"
          style={
            {
              "--burst-x": "26%",
              "--burst-y": "52%",
              color: "rgba(224,18,53,0.22)",
            } as React.CSSProperties
          }
          aria-hidden="true"
        />

        {/* Screentone rising off the floor of the frame */}
        <div
          className="tone tone-coarse tone-fade pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-1/2"
          style={{ color: "rgba(224,18,53,0.5)" }}
          aria-hidden="true"
        />

        {/* Content. Left-anchored, not centred: the composition leans
            forward instead of sitting still. */}
        <div className="relative z-10 w-full max-w-site mx-auto px-6 md:px-10 pt-20">
          <motion.span
            initial={reduce ? false : { opacity: 0, x: -18 }}
            animate={reduce ? undefined : { opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1, ease: SLAM }}
            className="font-mono block uppercase"
            style={{
              fontSize: "clamp(0.58rem, 1.2vw, 0.7rem)",
              letterSpacing: "0.42em",
              color: "var(--ani-gold)",
              textShadow: "0 1px 10px rgba(0,0,0,0.9)",
            }}
          >
            Since 2008 · Bengaluru
          </motion.span>

          <h1 className="mt-5 mb-0">
            <motion.span
              initial={reduce ? false : { opacity: 0, scale: 1.22, x: -30 }}
              animate={reduce ? undefined : { opacity: 1, scale: 1, x: 0 }}
              transition={{ duration: 0.42, delay: 0.24, ease: SLAM }}
              className="impact impact-edge block"
              style={{
                fontSize: "clamp(3.4rem, 13vw, 11rem)",
                color: "var(--rcb-paper)",
              }}
            >
              Bold
            </motion.span>
            <motion.span
              initial={reduce ? false : { opacity: 0, scale: 1.22, x: 30 }}
              animate={reduce ? undefined : { opacity: 1, scale: 1, x: 0 }}
              transition={{ duration: 0.42, delay: 0.4, ease: SLAM }}
              className="impact impact-edge impact-lean block"
              style={{
                fontSize: "clamp(3.4rem, 13vw, 11rem)",
                color: "var(--ani-crimson)",
                marginLeft: "0.06em",
              }}
            >
              Bloodline
            </motion.span>
          </h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={reduce ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.62, ease: SLAM }}
            className="font-mono mt-7 uppercase"
            style={{
              fontSize: "clamp(0.68rem, 1.5vw, 0.82rem)",
              letterSpacing: "0.26em",
              color: "rgba(245,240,232,0.78)",
              textShadow: "0 1px 12px rgba(0,0,0,0.9)",
            }}
          >
            Play Bold. Bleed Red &amp; Gold.
          </motion.p>
        </div>

        {/* The chant, vertical down the right edge */}
        <motion.div
          initial={reduce ? false : { opacity: 0 }}
          animate={reduce ? undefined : { opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.95 }}
          className="pointer-events-none absolute right-4 top-1/2 z-10 hidden -translate-y-1/2 md:block"
          style={{
            fontFamily: "var(--font-kannada), sans-serif",
            fontSize: "clamp(0.9rem, 1.6vw, 1.15rem)",
            fontWeight: 700,
            writingMode: "vertical-rl",
            letterSpacing: "0.18em",
            color: "rgba(245,240,232,0.5)",
            textShadow: "0 1px 12px rgba(0,0,0,0.9)",
          }}
          aria-label="Ee Sala Cup Namde"
        >
          {CHANT_KANNADA}
        </motion.div>

        {/* Angled panel edge. The hero doesn't end on a horizontal, it gets
            cut, the way a manga gutter slices the page. Two stacked clips:
            the crimson sits a few pixels proud of the ink so the diagonal
            reads as a drawn edge instead of dark-on-dark. */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[6]"
          style={{
            height: "clamp(52px, 7.5vw, 112px)",
            background: "var(--ani-crimson)",
            clipPath: "polygon(0 60%, 100% 0, 100% 100%, 0 100%)",
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[7]"
          style={{
            height: "clamp(48px, 7vw, 104px)",
            background: "var(--rcb-ink)",
            clipPath: "polygon(0 62%, 100% 0, 100% 100%, 0 100%)",
          }}
          aria-hidden="true"
        />
      </section>
    </>
  );
}
