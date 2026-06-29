"use client";

import { motion, useReducedMotion } from "motion/react";
import EmberCanvas from "./EmberCanvas";

// "Ee Sala" line 1 - cream white; "Cup " cream, "Namde" gold - climactic payoff
const CREAM = "#F5F0E8";
const GOLD = "#F5C518";

interface CharDef {
  char: string;
  color: string;
}

const LINE_1: CharDef[] = "Ee Sala".split("").map((c) => ({ char: c, color: CREAM }));
const LINE_2: CharDef[] = [
  ...("Cup ").split("").map((c) => ({ char: c, color: CREAM })),
  ...("Namde").split("").map((c) => ({ char: c, color: GOLD })),
];

const STAGGER = 0.055;
const INITIAL_DELAY = 0.35;
const LINE_1_LEN = LINE_1.length; // 7

const letterVariant = {
  hidden: {
    opacity: 0,
    y: 44,
    filter: "blur(8px)",
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.75,
      ease: [0.16, 1, 0.3, 1] as number[],
    },
  },
};

interface LineProps {
  chars: CharDef[];
  delayChildren: number;
  reduced: boolean;
}

function AnimatedLine({ chars, delayChildren, reduced }: LineProps) {
  const containerVariant = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: STAGGER,
        delayChildren,
      },
    },
  };

  if (reduced) {
    return (
      <div className="pb-[0.1em]">
        {chars.map((c, i) => (
          <span key={i} style={{ display: "inline-block", color: c.color }}>
            {c.char === " " ? " " : c.char}
          </span>
        ))}
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariant}
      initial="hidden"
      animate="visible"
      className="pb-[0.1em]"
    >
      {chars.map((c, i) => (
        <motion.span
          key={i}
          variants={letterVariant}
          style={{ display: "inline-block", color: c.color }}
        >
          {c.char === " " ? " " : c.char}
        </motion.span>
      ))}
    </motion.div>
  );
}

// Accent hairline that fades in after text completes
const ACCENT_DELAY = INITIAL_DELAY + (LINE_1_LEN + LINE_2.length - 1) * STAGGER + 0.75 + 0.3;

export default function Hero() {
  const reduce = useReducedMotion();

  return (
    <>
      <EmberCanvas />

      <section
        className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden select-none"
        style={{ backgroundColor: "#0A0A0A" }}
      >
        {/* Maroon undertone radial glow at center */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 50% 50%, rgba(30, 2, 2, 0.75) 0%, transparent 70%)",
          }}
        />

        {/* Edge vignette - deepens the dark corners */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 120% 100% at 50% 50%, transparent 40%, rgba(4, 0, 0, 0.85) 100%)",
          }}
        />

        {/* Main text block */}
        <div className="relative z-10 flex flex-col items-center gap-0">
          <div
            className="font-playfair italic font-black leading-[1.1] tracking-tight text-center"
            style={{ fontSize: "clamp(3.2rem, 9.5vw, 9rem)" }}
          >
            <AnimatedLine
              chars={LINE_1}
              delayChildren={INITIAL_DELAY}
              reduced={!!reduce}
            />
            <AnimatedLine
              chars={LINE_2}
              delayChildren={INITIAL_DELAY + LINE_1_LEN * STAGGER}
              reduced={!!reduce}
            />
          </div>
        </div>

        {/* Accent hairline - fades in after reveal completes */}
        {!reduce && (
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{
              duration: 1.4,
              delay: ACCENT_DELAY,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute bottom-[11%] left-1/2 -translate-x-1/2 h-px w-20"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, #B22222 35%, #F5C518 65%, transparent 100%)",
              transformOrigin: "center",
            }}
          />
        )}
      </section>
    </>
  );
}
