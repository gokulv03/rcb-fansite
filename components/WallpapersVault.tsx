"use client";

import Image from "next/image";
import { useState } from "react";

const GOLD = "#C8102E";
const CREAM = "#F5F0E8";

type Ratio = "9:16" | "16:9";

interface Wallpaper {
  id: number;
  label: string; // pill category
  ratio: Ratio;
  image?: string; // present = live wallpaper; absent = empty upload slot
  objectPosition?: string;
  subject?: string; // display name; defaults to "Virat Kohli"
  sticker?: boolean; // render as a centred cut-out on the dark tile, not full-bleed
}

// Drop an image path into `image` (and set the matching ratio) to publish a
// slot. `subject` names the frame — defaults to Virat Kohli for the portraits.
// Order matters. A 9:16 and a 16:9 card can never share a grid row: at equal
// column width the portrait stands ~1.78x its width tall while the landscape
// is only ~1.13x, so any mixed row gets sized by the portrait and leaves a
// hole under the landscape. Grouping the portraits first lets a 4-column
// grid tile exactly: one row of four phones, then the desktops in 2-column
// pairs, every row internally uniform.
const WALLPAPERS: Wallpaper[] = [
  { id: 1, label: "The Chase", ratio: "9:16", image: "/virat.jpg", objectPosition: "50% 30%" },
  { id: 3, label: "King 18", ratio: "9:16", image: "/king18.jpg", objectPosition: "50% 30%" },
  { id: 5, label: "Run Machine", ratio: "9:16", image: "/runmachine.jpg", objectPosition: "50% 30%" },
  { id: 7, label: "Red & Gold", ratio: "9:16", image: "/redgold.jpg", objectPosition: "50% 30%" },
  { id: 2, label: "Cover Drive", ratio: "16:9", image: "/coverdrive.jpg", objectPosition: "center" },
  { id: 4, label: "The Crest", ratio: "16:9", image: "/RCB.jpg", objectPosition: "center", subject: "Royal Challengers Bengaluru" },
  { id: 6, label: "Maestro", ratio: "16:9", image: "/maestro.jpg", objectPosition: "center" },
  { id: 8, label: "The Fortress", ratio: "16:9", image: "/stadium.png", sticker: true, subject: "M. Chinnaswamy Stadium" },
];

function DownloadIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function PlusMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function ImageGlyph({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="M21 15l-5-5L5 21" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export default function WallpapersVault() {
  const [selectedCard, setSelectedCard] = useState<Wallpaper | null>(null);

  return (
    <>
      <style>{`
        @keyframes wv-fadein {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes wv-modal-in {
          from { opacity: 0; }
          to   { opacity: 1; }
        }

        /* Fixed column count, not auto-fill. auto-fill lets the track count
           drift with viewport width, which reshuffles which card lands next
           to which and reintroduces mixed rows. A fixed count keeps the
           portrait row and the landscape pairs intact at every breakpoint.
           No dense packing: order is doing the work instead. */
        .wv-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 16px;
        }
        @media (min-width: 768px) {
          .wv-grid { grid-template-columns: repeat(4, 1fr); }
        }
        .wv-tall { aspect-ratio: 9 / 16; }
        /* Landscape always occupies two tracks, so at 2 columns it is a full
           width band and at 4 columns it pairs. Either way its row holds
           nothing but landscapes. */
        .wv-wide { aspect-ratio: 16 / 9; grid-column: span 2; }

        .wv-card {
          animation: wv-fadein 0.5s ease forwards;
          opacity: 0;
          position: relative;
          overflow: hidden;
          border-radius: 4px;
          background: #12100E;
          border: 1px solid rgba(255,255,255,0.07);
          transition: transform 0.4s cubic-bezier(0.22,1,0.36,1), border-color 0.4s ease;
        }
        .wv-live { cursor: pointer; }
        .wv-live:hover {
          transform: translateY(-6px);
          border-color: rgba(200,16,46,0.45);
        }

        .wv-img {
          position: absolute; inset: 0;
          width: 100%; height: 100%;
          object-fit: cover;
          transition: transform 0.6s cubic-bezier(0.22,1,0.36,1), filter 0.5s ease;
          filter: saturate(0.92) contrast(1.02);
        }
        .wv-live:hover .wv-img { transform: scale(1.06); filter: saturate(1.05) contrast(1.04); }

        .wv-sticker {
          transition: transform 0.5s cubic-bezier(0.22,1,0.36,1),
            filter 0.5s ease;
          filter: drop-shadow(0 18px 30px rgba(0,0,0,0.55));
        }
        .wv-live:hover .wv-sticker { transform: scale(1.05) translateY(-2px); }

        .wv-scrim-top {
          position: absolute; inset: 0 0 auto 0; height: 40%;
          background: linear-gradient(to bottom, rgba(0,0,0,0.55), transparent);
          pointer-events: none;
        }
        .wv-scrim-bottom {
          position: absolute; inset: auto 0 0 0; height: 55%;
          background: linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.25) 55%, transparent 100%);
          pointer-events: none;
        }

        .wv-pill {
          display: inline-flex; align-items: center; gap: 6px;
          border-radius: 2px;
          border: 1px solid rgba(255,255,255,0.22);
          background: rgba(10,10,12,0.5);
          backdrop-filter: blur(8px);
          padding: 5px 12px;
          font-size: 0.6rem; letter-spacing: 0.2em; text-transform: uppercase;
          color: ${CREAM};
          font-family: var(--font-mono), Consolas, monospace;
          white-space: nowrap;
        }
        .wv-pill-dot { width: 5px; height: 5px; border-radius: 50%; background: ${GOLD}; }

        .wv-plus {
          width: 30px; height: 30px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          border: 1px solid rgba(255,255,255,0.2);
          background: rgba(10,10,12,0.5);
          backdrop-filter: blur(8px);
          color: ${CREAM};
          transition: background 0.3s ease, color 0.3s ease, border-color 0.3s ease, transform 0.3s ease;
        }
        .wv-live:hover .wv-plus {
          background: ${GOLD}; color: #fff; border-color: ${GOLD}; transform: rotate(90deg);
        }

        /* Empty upload slot */
        .wv-slot {
          position: absolute; inset: 12px;
          border: 1.5px dashed rgba(200,16,46,0.28);
          border-radius: 2px;
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          gap: 12px; text-align: center;
          transition: border-color 0.35s ease, background 0.35s ease;
        }
        .wv-card:hover .wv-slot {
          border-color: rgba(200,16,46,0.6);
          background: rgba(200,16,46,0.04);
        }
        .wv-slot-icon {
          width: 54px; height: 54px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          border: 1px solid rgba(200,16,46,0.3);
          color: ${GOLD};
          transition: transform 0.35s ease, background 0.35s ease;
        }
        .wv-card:hover .wv-slot-icon { transform: translateY(-3px); background: rgba(200,16,46,0.08); }

        .wv-modal-backdrop { animation: wv-modal-in 0.24s ease forwards; }
        .wv-modal-close {
          position: absolute; top: 1rem; right: 1rem;
          width: 40px; height: 40px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          background: rgba(0,0,0,0.55);
          border: 1px solid rgba(245,240,232,0.25);
          color: ${CREAM}; cursor: pointer; backdrop-filter: blur(6px);
          transition: border-color 0.18s ease, background 0.18s ease; z-index: 3;
        }
        .wv-modal-close:hover { border-color: ${CREAM}; background: rgba(0,0,0,0.75); }

        .wv-dl-btn {
          display: inline-flex; align-items: center; gap: 10px;
          background: ${GOLD}; color: #fff;
          font-family: var(--font-mono), Consolas, monospace;
          font-size: 0.72rem; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase;
          padding: 13px 28px; border: none; border-radius: 2px;
          cursor: pointer; text-decoration: none;
          transition: background 0.2s ease;
        }
        .wv-dl-btn:hover { background: #e2333f; }
      `}</style>

      <section style={{ backgroundColor: "#0C0A09" }} aria-label="Wallpapers Vault" className="relative w-full overflow-hidden">
        <div
          className="relative mx-auto max-w-site px-6 md:px-10"
          style={{ paddingTop: "min(12vh, 120px)", paddingBottom: "min(12vh, 120px)" }}
        >
          {/* ── Heading ──
              Stacked rather than split. A big left headline with a small
              paragraph floating in the top right corner has nothing to align
              to and reads as a layout accident. */}
          <div>
            <div>
              <h2
                className="impact impact-edge-crimson text-[#F5F0E8]"
                style={{ fontSize: "var(--fs-display)" }}
              >
                Wear the <span className="impact-accent" style={{ color: "#C8102E" }}>red</span>.
              </h2>
            </div>
            <p
              className="mt-6 max-w-[46ch] font-inter"
              style={{ fontSize: "0.875rem", lineHeight: 1.75, color: `${CREAM}8C` }}
            >
              Red and gold, sized for every screen. Tap a frame to preview and
              download for phone (9:16) or desktop (16:9).
            </p>
          </div>

          {/* ── Grid ── */}
          <div className="wv-grid" style={{ marginTop: "clamp(2.5rem, 6vw, 4rem)" }}>
            {WALLPAPERS.map((card, i) => {
              const wide = card.ratio === "16:9";
              const ratioClass = wide ? "wv-wide" : "wv-tall";

              // ── Sticker card (transparent cut-out centred on the dark tile) ──
              if (card.image && card.sticker) {
                return (
                  <div
                    key={card.id}
                    className={`wv-card wv-live ${ratioClass}`}
                    style={{ animationDelay: `${i * 45}ms` }}
                    onClick={() => setSelectedCard(card)}
                    role="button"
                    aria-label={`${card.subject ?? card.label} 3D miniature`}
                  >
                    <div style={{ position: "absolute", inset: 0, padding: "18px 18px 44px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <div style={{ position: "relative", width: "100%", height: "100%" }}>
                        <Image
                          src={card.image}
                          alt={`${card.subject ?? card.label} 3D miniature`}
                          fill
                          sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 560px"
                          className="wv-sticker"
                          style={{ objectFit: "contain" }}
                        />
                      </div>
                    </div>

                    <div style={{ position: "absolute", top: 14, left: 14, right: 14, display: "flex", alignItems: "center", justifyContent: "space-between", zIndex: 2 }}>
                      <span className="wv-pill"><span className="wv-pill-dot" />{card.label}</span>
                      <span className="wv-plus"><PlusMark size={15} /></span>
                    </div>

                    <div style={{ position: "absolute", left: 18, right: 18, bottom: 16, zIndex: 2 }}>
                      <p style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.95rem", fontWeight: 600, color: CREAM, margin: 0, lineHeight: 1.2 }}>
                        {card.subject ?? card.label}
                      </p>
                      <p style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.62rem", letterSpacing: "var(--ls-label)", textTransform: "uppercase", color: "var(--crimson-label)", opacity: 0.75, marginTop: 4 }}>
                        {card.ratio} · {wide ? "Desktop" : "Phone"}
                      </p>
                    </div>
                  </div>
                );
              }

              // ── Live wallpaper card ──
              if (card.image) {
                return (
                  <div
                    key={card.id}
                    className={`wv-card wv-live cel ${ratioClass}`}
                    style={{ animationDelay: `${i * 45}ms` }}
                    onClick={() => setSelectedCard(card)}
                    role="button"
                    aria-label={`${card.subject ?? "Virat Kohli"} wallpaper`}
                  >
                    <Image
                      src={card.image}
                      alt={`${card.subject ?? "Virat Kohli"} wallpaper`}
                      fill
                      sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 320px"
                      className="wv-img"
                      style={{ objectFit: "cover", objectPosition: card.objectPosition ?? "center" }}
                    />
                    <div className="wv-scrim-top" aria-hidden />
                    <div className="wv-scrim-bottom" aria-hidden />

                    <div style={{ position: "absolute", top: 14, left: 14, right: 14, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <span className="wv-pill"><span className="wv-pill-dot" />{card.label}</span>
                      <span className="wv-plus"><PlusMark size={15} /></span>
                    </div>

                    <div style={{ position: "absolute", left: 18, right: 18, bottom: 16 }}>
                      <p style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.95rem", fontWeight: 600, color: CREAM, margin: 0, lineHeight: 1.2 }}>
                        {card.subject ?? "Virat Kohli"}
                      </p>
                      <p style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.62rem", letterSpacing: "var(--ls-label)", textTransform: "uppercase", color: "var(--crimson-label)", opacity: 0.75, marginTop: 4 }}>
                        {card.ratio} · {wide ? "Desktop" : "Phone"}
                      </p>
                    </div>
                  </div>
                );
              }

              // ── Empty upload slot ──
              return (
                <div
                  key={card.id}
                  className={`wv-card ${ratioClass}`}
                  style={{ animationDelay: `${i * 45}ms` }}
                  aria-label={`Empty ${card.ratio} wallpaper slot`}
                >
                  <div style={{ position: "absolute", top: 14, left: 14, right: 14, display: "flex", alignItems: "center", justifyContent: "space-between", zIndex: 1 }}>
                    <span className="wv-pill"><span className="wv-pill-dot" />{card.label}</span>
                    <span className="wv-pill" style={{ letterSpacing: "var(--ls-label)" }}>{card.ratio}</span>
                  </div>

                  <div className="wv-slot">
                    <span className="wv-slot-icon"><ImageGlyph size={24} /></span>
                    <div>
                      <p style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.8rem", fontWeight: 600, color: `${CREAM}BF`, margin: 0 }}>
                        Add wallpaper
                      </p>
                      <p style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontSize: "0.6rem", letterSpacing: "var(--ls-label)", textTransform: "uppercase", color: `${CREAM}8C`, marginTop: 5 }}>
                        {wide ? "Desktop · 16:9" : "Phone · 9:16"}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Modal (live cards only) ── */}
        {selectedCard && selectedCard.image && (
          <div
            className="wv-modal-backdrop"
            style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.94)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: "1.5rem" }}
            onClick={() => setSelectedCard(null)}
          >
            <div
              style={{
                position: "relative",
                width: selectedCard.ratio === "16:9" ? "min(860px, 92vw)" : "min(360px, 82vw)",
                aspectRatio: selectedCard.ratio === "16:9" ? "16 / 9" : "9 / 16",
                maxHeight: "88vh",
                background: "#12100E",
                borderRadius: "18px",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
                border: "1px solid rgba(255,255,255,0.08)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <Image
                src={selectedCard.image}
                alt={`${selectedCard.subject ?? "Virat Kohli"} wallpaper`}
                fill
                sizes="(max-width: 768px) 82vw, 860px"
                style={{
                  objectFit: selectedCard.sticker ? "contain" : "cover",
                  objectPosition: selectedCard.objectPosition ?? "center",
                  padding: selectedCard.sticker ? "clamp(1rem, 4vw, 2.25rem)" : 0,
                }}
              />
              <div aria-hidden style={{ position: "absolute", inset: "auto 0 0 0", height: "45%", background: "linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 100%)" }} />

              <button className="wv-modal-close" onClick={() => setSelectedCard(null)} aria-label="Close preview">
                <CloseIcon />
              </button>

              <div style={{ position: "relative", padding: "clamp(1.25rem, 4vw, 1.75rem)" }}>
                <span className="wv-pill" style={{ marginBottom: "0.85rem" }}>
                  <span className="wv-pill-dot" />{selectedCard.label}
                </span>
                <h3 style={{ fontFamily: "var(--font-inter), system-ui, sans-serif", fontWeight: 600, fontSize: "1.4rem", color: CREAM, margin: "0 0 1.1rem", lineHeight: 1.1 }}>
                  {selectedCard.subject ?? "Virat Kohli"}
                </h3>
                <a className="wv-dl-btn" href={selectedCard.image} download={`rcb-${selectedCard.label.toLowerCase().replace(/\s+/g, "-")}-${selectedCard.id}${selectedCard.image.slice(selectedCard.image.lastIndexOf("."))}`}>
                  <DownloadIcon size={15} />
                  Download
                </a>
              </div>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
