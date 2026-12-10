"use client";

import { useState } from "react";
import { scrollToSection, scrollToY } from "@/lib/lenis";
import s from "./Navbar.module.css";

// label, then the aria-label of the section it scrolls to
const LINKS: [string, string][] = [
  ["Seasons", "RCB season timeline, 2008 to 2026"],
  ["Legends", "Hall of Legends"],
  ["Squad", "Current Squad"],
  ["Fixtures", "Match Centre"],
  ["Wallpapers", "Wallpapers Vault"],
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const go = (target: string | null) => {
    setOpen(false);
    if (target) scrollToSection(target, { duration: 1.6 });
    else scrollToY(0, { duration: 1.6 });
  };
  return (
    <header className={s.bar} data-open={open}>
      <button className={s.mark} aria-label="Back to top" onClick={() => go(null)}>
        RCB
      </button>
      <button className={s.menu} aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen((v) => !v)}>
        {open ? "Close" : "Menu"}
      </button>
      <nav id="site-nav" aria-label="Primary">
        {LINKS.map(([label, target]) => (
          <button key={label} onClick={() => go(target)}>
            {label}
          </button>
        ))}
      </nav>
    </header>
  );
}
