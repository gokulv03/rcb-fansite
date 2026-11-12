"use client";

import { scrollToY, scrollToSection } from "@/lib/lenis";

const GOLD = "#C8102E";
const CREAM = "#F5F0E8";

const NAV: { label: string; target: string | null }[] = [
  { label: "Match Centre", target: "Match Centre" },
  { label: "The Chronicle", target: "RCB season timeline, 2008 to 2026" },
  { label: "Legends", target: "Hall of Legends" },
  { label: "Wallpapers", target: "Wallpapers Vault" },
  { label: "12th Man", target: "The 12th Man Speaks" },
];

function scrollTo(target: string | null) {
  if (target == null) {
    // Back to top is a longer journey, so it gets a longer glide.
    scrollToY(0, { duration: 1.4 });
    return;
  }
  scrollToSection(target, { offset: -60 });
}

function Social({ label, href, children }: { label: string; href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="ft-social"
    >
      {children}
    </a>
  );
}

export default function Footer() {
  return (
    <footer
      style={{
        background: "linear-gradient(to bottom, #0C0A09 0%, #0A0807 100%)",
        borderTop: "1px solid rgba(200,16,46,0.12)",
      }}
      aria-label="Site footer"
    >
      <div className="mx-auto max-w-site px-6 md:px-10" style={{ paddingTop: "min(10vh, 96px)", paddingBottom: "2.5rem" }}>
        {/* Sign-off */}
        <p
          className="impact impact-edge-crimson"
          style={{ fontSize: "var(--fs-display)", color: CREAM }}
        >
          Ee Sala Cup <span style={{ color: GOLD }}>Namde</span>.
        </p>
        {/* the same chant in its own script, closing the loop the hero opened */}
        <p
          style={{
            fontFamily: "var(--font-kannada), sans-serif",
            fontSize: "var(--fs-lead)",
            fontWeight: 700,
            letterSpacing: "var(--ls-tight)",
            color: `${CREAM}8C`,
            marginTop: "0.75rem",
          }}
          aria-label="Ee Sala Cup Namde"
        >
          ಈ ಸಲ ಕಪ್ ನಮ್ದೇ
        </p>
        <p
          className="mt-4 font-inter"
          style={{ fontSize: "0.875rem", lineHeight: 1.75, color: `${CREAM}8C`, maxWidth: "44ch" }}
        >
          A fan-made tribute to eighteen years of heartbreak, and the glory that
          finally came home. Play bold. Bleed red and gold. Forever.
        </p>

        {/* Columns */}
        <div
          className="mt-14 grid gap-10"
          style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}
        >
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3">
              <span
                style={{
                  width: 40, height: 40, borderRadius: 4,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  border: `1.5px solid ${GOLD}70`,
                  background: "radial-gradient(120% 120% at 50% 0%, rgba(200,16,46,0.14), transparent 70%), #100E0C",
                  fontFamily: "var(--font-display), sans-serif",
                  fontSize: "0.75rem", color: "var(--crimson-label)",
                }}
              >
                RCB
              </span>
              <span style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.62rem", letterSpacing: "var(--ls-label)", textTransform: "uppercase", color: `${CREAM}8C`, lineHeight: 1.4 }}>
                Royal Challengers<br />Bengaluru
              </span>
            </div>
            <div className="mt-5 flex gap-3">
              <Social label="X (Twitter)" href="https://x.com/RCBTweets">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 1.6h3.5l-7.6 8.7L23.7 22h-7l-5.5-7.2L4.9 22H1.4l8.1-9.3L.7 1.6h7.2l5 6.6 5.9-6.6Zm-1.2 18.3h1.9L6.4 3.6H4.3l13.4 16.3Z"/></svg>
              </Social>
              <Social label="Instagram" href="https://instagram.com/royalchallengers.bengaluru">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>
              </Social>
              <Social label="YouTube" href="https://youtube.com/@RoyalChallengersBengaluru">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M23 12s0-3.2-.4-4.7a2.5 2.5 0 0 0-1.8-1.8C19.3 5 12 5 12 5s-7.3 0-8.8.5a2.5 2.5 0 0 0-1.8 1.8C1 8.8 1 12 1 12s0 3.2.4 4.7a2.5 2.5 0 0 0 1.8 1.8C4.7 19 12 19 12 19s7.3 0 8.8-.5a2.5 2.5 0 0 0 1.8-1.8C23 15.2 23 12 23 12ZM9.8 15.3V8.7l6 3.3-6 3.3Z"/></svg>
              </Social>
              <Social label="Facebook" href="https://facebook.com/RoyalChallengersBengaluru">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.2c-1.2 0-1.6.8-1.6 1.6V12h2.7l-.4 2.9h-2.3v7A10 10 0 0 0 22 12Z"/></svg>
              </Social>
            </div>
          </div>

          {/* Explore */}
          <div>
            <h3 style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.62rem", letterSpacing: "var(--ls-label)", textTransform: "uppercase", color: `${CREAM}8C`, marginBottom: "1rem" }}>
              Explore
            </h3>
            <ul className="flex flex-col gap-3">
              {NAV.map((n) => (
                <li key={n.label}>
                  <button className="ft-link" onClick={() => scrollTo(n.target)}>
                    {n.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Honours */}
          <div>
            <h3 style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.62rem", letterSpacing: "var(--ls-label)", textTransform: "uppercase", color: `${CREAM}8C`, marginBottom: "1rem" }}>
              Honours
            </h3>
            <ul className="flex flex-col gap-3" style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.82rem", color: `${CREAM}8C` }}>
              <li>🏆 IPL Champions · 2025</li>
              <li>🏆 IPL Champions · 2026</li>
              <li style={{ color: `${CREAM}8C` }}>Runners-up · 2009, 2011, 2016</li>
            </ul>
          </div>

          {/* Back to top */}
          <div className="flex flex-col items-start justify-start">
            <h3 style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.62rem", letterSpacing: "var(--ls-label)", textTransform: "uppercase", color: `${CREAM}8C`, marginBottom: "1rem" }}>
              The Roar
            </h3>
            <button className="ft-top" onClick={() => scrollTo(null)}>
              Back to top ↑
            </button>
          </div>
        </div>

        {/* Bottom bar */}
        <div
          className="mt-14 flex flex-col gap-2 border-t pt-6 sm:flex-row sm:items-center sm:justify-between"
          style={{ borderColor: "rgba(255,255,255,0.07)" }}
        >
          <p style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.68rem", color: `${CREAM}8C`, letterSpacing: "var(--ls-tight)" }}>
            © 2026 · A fan tribute. Not affiliated with RCB, IPL or the BCCI.
          </p>
          <p style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.68rem", color: `${CREAM}8C`, letterSpacing: "var(--ls-tight)" }}>
            Built with <span style={{ color: "var(--crimson-label)" }}>♥</span> in Bengaluru
          </p>
        </div>
      </div>
    </footer>
  );
}
