"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import styles from "./SeasonTimeline.module.css";

interface SplitFlapDigitProps {
  target: number;
  active: boolean;
  // total spin steps before settling; larger = longer flutter
  spins: number;
  stepMs: number;
}

function SplitFlapDigit({ target, active, spins, stepMs }: SplitFlapDigitProps) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!active) return;
    if (reduce) {
      setDisplay(target);
      return;
    }
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      if (i >= spins) {
        setDisplay(target);
        clearInterval(id);
      } else {
        setDisplay(Math.floor(Math.random() * 10));
      }
    }, stepMs);
    return () => clearInterval(id);
  }, [active, target, reduce, spins, stepMs]);

  return (
    <span className={styles.flapCell}>
      {/* key forces a fresh node on every change so the flip keyframe replays */}
      <span key={display} className={styles.flapDigit}>
        {display}
      </span>
    </span>
  );
}

interface SplitFlapNumberProps {
  value: number;
  active: boolean;
  className?: string;
}

/**
 * Renders a number as a row of split-flap cells. Each digit flutters
 * through random values and settles on its target when `active` flips
 * true (driven by the parent's IntersectionObserver). Leftmost digits
 * settle first for a left-to-right "locking in" feel.
 */
export default function SplitFlapNumber({
  value,
  active,
  className,
}: SplitFlapNumberProps) {
  const digits = String(value).split("").map(Number);
  const count = digits.length;

  return (
    <span className={className} style={{ display: "inline-flex" }}>
      {digits.map((d, i) => (
        <SplitFlapDigit
          key={i}
          target={d}
          active={active}
          // earlier (left) digits get fewer spins so they lock first
          spins={10 + i * 5}
          stepMs={55}
        />
      ))}
    </span>
  );
}
