"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import EmberCanvas from "./EmberCanvas";

export default function Hero() {
  const reduce = useReducedMotion();

  return (
    <>
      <EmberCanvas />

      <section
        className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden select-none"
        style={{ backgroundColor: "#0A0A0A" }}
      >
        {/* Optimised hero photo — priority so it loads first (LCP) */}
        <Image
          src="/hero.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          style={{ objectFit: "cover", objectPosition: "center", zIndex: 0 }}
        />

        {/* Photo darkening layer */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "rgba(0, 0, 0, 0.52)" }}
        />

        {/* Ambient red glow — sole red presence in the background */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 60% 40% at 50% 0%, rgba(178, 34, 34, 0.05) 0%, transparent 100%)",
          }}
        />

        {/* Edge vignette - pure black corners */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 120% 100% at 50% 50%, transparent 40%, rgba(0, 0, 0, 0.85) 100%)",
          }}
        />

        {/* Main text */}
        <div className="relative z-10 flex flex-col items-center px-6">
          {/* Eyebrow — label alone, no flanking rules */}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={reduce ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="mb-7"
          >
            <span
              className="font-inter uppercase whitespace-nowrap"
              style={{
                fontSize: "clamp(0.6rem, 1.4vw, 0.72rem)",
                letterSpacing: "0.46em",
                color: "#F5C518",
                opacity: 0.82,
                textShadow: "0 1px 12px rgba(0,0,0,0.9)",
              }}
            >
              Since 2008 · Bengaluru
            </span>
          </motion.div>

          {/* Title */}
          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 30 }}
            animate={reduce ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 1.1, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
            style={{
              fontFamily: "var(--font-display), sans-serif",
              fontSize: "clamp(2.2rem, 7.5vw, 6.5rem)",
              fontWeight: 400,
              letterSpacing: "0.16em",
              lineHeight: 1.1,
              textTransform: "uppercase",
              textAlign: "center",
              margin: 0,
            }}
          >
            <span
              style={{
                display: "block",
                color: "#F5F0E8",
                textShadow: "0 4px 44px rgba(0,0,0,0.85)",
              }}
            >
              Bold
            </span>
            <span
              style={{
                display: "block",
                color: "#C8102E",
                /* dark shadow guarantees separation from the photo; the faint
                   crimson halo lifts the word without reading as neon glow */
                textShadow:
                  "0 4px 34px rgba(0,0,0,0.85), 0 2px 40px rgba(200,16,46,0.35)",
              }}
            >
              Bloodline
            </span>
          </motion.h1>

          {/* Tagline */}
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={reduce ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="mt-7 font-inter"
            style={{
              fontSize: "clamp(0.72rem, 1.8vw, 0.9rem)",
              letterSpacing: "0.28em",
              textTransform: "uppercase",
              color: "rgba(245,240,232,0.72)",
              textShadow: "0 1px 14px rgba(0,0,0,0.9)",
            }}
          >
            Play Bold. Bleed Red &amp; Gold.
          </motion.p>
        </div>

        {/* Accent hairline */}
        {!reduce && (
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 1.4, delay: 1.6, ease: [0.16, 1, 0.3, 1] }}
            className="absolute bottom-[11%] left-1/2 -translate-x-1/2 h-px w-20"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, #B22222 35%, #F5C518 65%, transparent 100%)",
              transformOrigin: "center",
            }}
          />
        )}

        {/* Bottom fade — dissolves the photo into the next section */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[5]"
          style={{
            height: "38%",
            background:
              "linear-gradient(to bottom, transparent 0%, rgba(10,10,10,0.65) 55%, #0A0A0A 100%)",
          }}
        />

      </section>
    </>
  );
}
