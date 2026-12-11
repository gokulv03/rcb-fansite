"use client";

import { useEffect, useState } from "react";
import { scrollToSection, scrollToY } from "@/lib/lenis";
import s from "./Navbar.module.css";

// label, the aria-label of the section it scrolls to, and its icon for the dock
const LINKS: { label: string; target: string; icon: React.ReactNode }[] = [
  {
    label: "Seasons",
    target: "RCB season timeline, 2008 to 2026",
    icon: <path d="M7 4h10v5a5 5 0 0 1-10 0V4Zm0 2H4v1.5A3 3 0 0 0 7 10.500M17 6h3v1.500A3 3 0 0 1 17 10.500M12 14v4m-4 2h8" />,
  },
  {
    label: "Legends",
    target: "Hall of Legends",
    icon: <path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8L12 3.500Z" />,
  },
  {
    label: "Squad",
    target: "Current Squad",
    icon: <path d="m8 4-5 3 2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0Z" />,
  },
  {
    label: "Fixtures",
    target: "Match Centre",
    icon: <path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Zm0 3h16M8.500 4v4m7-4v4M8 15h3" />,
  },
  {
    label: "Widgets",
    target: "Desktop widget",
    icon: <path d="M4 6a2 2 0 0 1 2-2h5v16H6a2 2 0 0 1-2-2V6Zm11-2h3a2 2 0 0 1 2 2v5h-5V4Zm2.500 11v5M15 17.500h5" />,
  },
  {
    label: "Wallpapers",
    target: "Wallpapers Vault",
    icon: <path d="M7 5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5Zm0 11 4-4 6 6" />,
  },
];

/** A glass bar along the top on a laptop, and a dock of icons under your thumb on a phone. */
export default function Navbar() {
  const [here, setHere] = useState("");

  useEffect(() => {
    // whichever section crosses the middle of the screen is the one you are in
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          const name = e.target.getAttribute("aria-label")!;
          setHere((h) => (e.isIntersecting ? name : h === name ? "" : h));
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const l of LINKS) {
      const el = document.querySelector(`[aria-label="${l.target}"]`);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);

  return (
    <header className={s.bar} data-inside={here !== ""}>
      <button className={s.mark} aria-label="Back to top" onClick={() => scrollToY(0, { duration: 1.6 })}>
        RCB
      </button>
      <nav aria-label="Primary">
        {LINKS.map((l) => (
          <button key={l.label} aria-current={here === l.target || undefined} onClick={() => scrollToSection(l.target, { duration: 1.6 })}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {l.icon}
            </svg>
            <span>{l.label}</span>
          </button>
        ))}
      </nav>
    </header>
  );
}
