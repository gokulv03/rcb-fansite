"use client";

import { useEffect, useState } from "react";
import { scrollToY, scrollToSection } from "@/lib/lenis";

const GOLD = "#C8102E";
const CREAM = "#F5F0E8";

// label → the section's aria-label to scroll to (Home scrolls to very top)
const LINKS: { label: string; target: string | null }[] = [
  { label: "Home", target: null },
  { label: "Match", target: "Match Centre" },
  { label: "Seasons", target: "RCB season timeline, 2008 to 2026" },
  { label: "Legends", target: "Hall of Legends" },
  { label: "Wallpapers", target: "Wallpapers Vault" },
  { label: "12th Man", target: "The 12th Man Speaks" },
];

const NAV_H = 66;

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const go = (target: string | null) => {
    setOpen(false);
    if (target == null) {
      scrollToY(0, { duration: 1.4 });
      return;
    }
    // offset clears the fixed navbar so the section heading isn't tucked under it
    scrollToSection(target, { offset: -(NAV_H - 6) });
  };

  return (
    <>
      <header
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 60,
          height: NAV_H,
          background: scrolled ? "rgba(10,10,10,0.72)" : "transparent",
          backdropFilter: scrolled ? "blur(12px)" : "none",
          WebkitBackdropFilter: scrolled ? "blur(12px)" : "none",
          borderBottom: scrolled ? "1px solid rgba(200,16,46,0.12)" : "1px solid transparent",
          transition: "background 0.35s ease, border-color 0.35s ease, backdrop-filter 0.35s ease",
        }}
      >
        <nav
          className="mx-auto flex h-full max-w-site items-center justify-between px-6 md:px-10"
          aria-label="Primary"
        >
          {/* Logo / monogram */}
          <button
            onClick={() => go(null)}
            className="flex items-center gap-3"
            style={{ background: "none", border: "none", cursor: "pointer" }}
            aria-label="Back to top"
          >
            <span
              aria-hidden
              style={{
                width: 36,
                height: 44,
                borderRadius: 4,
                // Crop the gold crest + "RCB" lettering out of the wide banner
                // via background sizing/position; the mark sits on near-black
                // so it blends into the dark badge. Tuned to the logo.png layout.
                backgroundImage: "url(/logo.png)",
                backgroundRepeat: "no-repeat",
                backgroundSize: "185px auto",
                backgroundPosition: "-75px -4px",
                border: `1.5px solid ${GOLD}55`,
                boxShadow: "0 6px 20px -8px rgba(200,16,46,0.5)",
              }}
            />
            <span
              className="hidden sm:block text-left"
              style={{
                fontFamily: "var(--font-inter), system-ui, sans-serif",
                fontSize: "0.6rem",
                letterSpacing: "var(--ls-label)",
                textTransform: "uppercase",
                color: `${CREAM}8C`,
                lineHeight: 1.4,
              }}
            >
              Royal Challengers
              <br />
              Bengaluru
            </span>
          </button>

          {/* Desktop links */}
          <div className="hidden items-center gap-6 md:flex lg:gap-7">
            {LINKS.map((l) => (
              <button key={l.label} className="nav-link" onClick={() => go(l.target)}>
                {l.label}
              </button>
            ))}
            <span
              className="hidden items-center gap-2 lg:flex"
              style={{
                marginLeft: 6,
                padding: "6px 13px",
                borderRadius: 2,
                border: `1px solid ${GOLD}45`,
                background: "rgba(200,16,46,0.06)",
                fontFamily: "var(--font-inter), system-ui, sans-serif",
                fontSize: "0.6rem",
                letterSpacing: "var(--ls-label)",
                textTransform: "uppercase",
                color: "var(--crimson-label)",
                whiteSpace: "nowrap",
              }}
            >
              🏆 2× Champions
            </span>
          </div>

          {/* Mobile burger */}
          <button
            className="flex flex-col items-center justify-center gap-[5px] md:hidden"
            style={{ width: 40, height: 40, background: "none", border: "none", cursor: "pointer" }}
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            <span className="nav-burger-line" style={{ transform: open ? "translateY(6.5px) rotate(45deg)" : "none" }} />
            <span className="nav-burger-line" style={{ opacity: open ? 0 : 1 }} />
            <span className="nav-burger-line" style={{ transform: open ? "translateY(-6.5px) rotate(-45deg)" : "none" }} />
          </button>
        </nav>

        {/* Mobile dropdown */}
        <div
          className="nav-mobile md:hidden"
          style={{
            maxHeight: open ? 340 : 0,
            opacity: open ? 1 : 0,
            background: "rgba(10,10,10,0.94)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            borderBottom: open ? "1px solid rgba(200,16,46,0.12)" : "none",
          }}
        >
          <div className="flex flex-col px-6 py-3">
            {LINKS.map((l) => (
              <button
                key={l.label}
                onClick={() => go(l.target)}
                style={{
                  textAlign: "left",
                  padding: "13px 4px",
                  background: "none",
                  border: "none",
                  borderBottom: "1px solid rgba(255,255,255,0.06)",
                  color: `${CREAM}BF`,
                  fontFamily: "var(--font-inter), system-ui, sans-serif",
                  fontSize: "0.8rem",
                  letterSpacing: "var(--ls-tight)",
                  textTransform: "uppercase",
                  cursor: "pointer",
                }}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </header>
    </>
  );
}
