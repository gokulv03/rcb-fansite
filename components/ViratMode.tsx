"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const GOLD = "#F5C518";
const RED = "#B22222";
const CREAM = "#F5F0E8";

const KONAMI: string[] = [
  "ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown",
  "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight",
  "b", "a",
];

const LETTERS = "CHASE MASTER".split("");
// Alternate gold/red counting only non-space letters: C=gold H=red A=gold S=red E=gold M=red A=gold S=red T=gold E=red R=gold
const LETTER_COLORS = (() => {
  let n = 0;
  return "CHASE MASTER".split("").map(ch => {
    if (ch === " ") return CREAM;
    return n++ % 2 === 0 ? GOLD : RED;
  });
})();

const STATS = [
  "9,346 RUNS",
  "9 CENTURIES",
  "68 HALF-CENTURIES",
  "AVG 40.42",
  "282 MATCHES",
  "SR 134.86",
  "175* HIGHEST SCORE",
  "MOST RUNS IN IPL HISTORY",
  "ORANGE CAP × 4",
  "THE KING OF CHINNASWAMY",
  "RCB 2008-2026",
];

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  r: number; color: string; alpha: number;
}

// Web Audio bass thud: sub-oscillator sweep + filtered noise transient
function playThud(ctx: AudioContext): void {
  const t = ctx.currentTime;

  // Sub-bass pitch sweep
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(100, t);
  osc.frequency.exponentialRampToValueAtTime(28, t + 0.26);
  oscGain.gain.setValueAtTime(1.2, t);
  oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.4);

  // Click transient: shaped white noise through a lowpass
  const len = Math.floor(ctx.sampleRate * 0.07);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow((len - i) / len, 3);
  }
  const ns = ctx.createBufferSource();
  ns.buffer = buf;
  const flt = ctx.createBiquadFilter();
  flt.type = "lowpass";
  flt.frequency.value = 200;
  const nsGain = ctx.createGain();
  nsGain.gain.setValueAtTime(0.6, t);
  ns.connect(flt);
  flt.connect(nsGain);
  nsGain.connect(ctx.destination);
  ns.start(t);
  ns.stop(t + 0.08);
}

type Phase = "idle" | "fading-in" | "active" | "fading-out";

export default function ViratMode() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [mounted, setMounted] = useState(false);
  const [revealed, setRevealed] = useState<boolean[]>(
    Array(LETTERS.length).fill(false)
  );
  const [showStats, setShowStats] = useState(false);
  const [showQuote, setShowQuote] = useState(false);
  const [showLine, setShowLine] = useState(false);

  const phaseRef = useRef<Phase>("idle");
  const konamiIdx = useRef(0);
  const tapCount = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout>>();
  const audioCtxRef = useRef<AudioContext | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number>();

  // Keep ref in sync so event handlers never read stale closures
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // One-frame defer so the initial opacity:0 is painted before transitioning to 1
  useEffect(() => {
    if (phase !== "idle") {
      const id = requestAnimationFrame(() => setMounted(true));
      return () => cancelAnimationFrame(id);
    }
    setMounted(false);
  }, [phase]);

  const close = useCallback(() => {
    phaseRef.current = "fading-out";
    setPhase("fading-out");
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setTimeout(() => {
      setPhase("idle");
      setMounted(false);
      setRevealed(Array(LETTERS.length).fill(false));
      setShowStats(false);
      setShowQuote(false);
      setShowLine(false);
    }, 720);
  }, []);

  const runAnimation = useCallback(async () => {
    // Boot audio context (requires user-gesture context — trigger provides it)
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AC) audioCtxRef.current = new AC();
    } catch { /* audio unavailable */ }

    // Letter-by-letter reveal with thud on each
    for (let i = 0; i < LETTERS.length; i++) {
      const p = phaseRef.current;
      if (p === "fading-out" || p === "idle") return;

      if (LETTERS[i] === " ") {
        setRevealed(prev => {
          const n = [...prev]; n[i] = true; return n;
        });
        await new Promise<void>(r => setTimeout(r, 60));
        continue;
      }

      await new Promise<void>(r => setTimeout(r, 145));
      if (phaseRef.current === "fading-out" || phaseRef.current === "idle") return;
      setRevealed(prev => { const n = [...prev]; n[i] = true; return n; });
      if (audioCtxRef.current) playThud(audioCtxRef.current);
    }

    await new Promise<void>(r => setTimeout(r, 420));
    if (phaseRef.current === "fading-out" || phaseRef.current === "idle") return;
    setShowStats(true);

    await new Promise<void>(r => setTimeout(r, 980));
    if (phaseRef.current === "fading-out" || phaseRef.current === "idle") return;
    setShowQuote(true);

    await new Promise<void>(r => setTimeout(r, 540));
    if (phaseRef.current === "fading-out" || phaseRef.current === "idle") return;
    setShowLine(true);
  }, []);

  const startParticles = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const W = canvas.width;
    const H = canvas.height;

    particlesRef.current = Array.from({ length: 90 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.38,
      vy: -(Math.random() * 0.65 + 0.18),
      r: Math.random() * 2.2 + 0.5,
      color: Math.random() > 0.55 ? GOLD : RED,
      alpha: Math.random() * 0.5 + 0.12,
    }));

    const ctx2d = canvas.getContext("2d");
    if (!ctx2d) return;

    const draw = () => {
      ctx2d.clearRect(0, 0, W, H);
      for (const p of particlesRef.current) {
        ctx2d.globalAlpha = p.alpha;
        ctx2d.fillStyle = p.color;
        ctx2d.beginPath();
        ctx2d.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx2d.fill();
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -8) p.y = H + 8;
        if (p.x < -8) p.x = W + 8;
        if (p.x > W + 8) p.x = -8;
      }
      ctx2d.globalAlpha = 1;
      rafRef.current = requestAnimationFrame(draw);
    };
    draw();
  }, []);

  const trigger = useCallback(() => {
    if (phaseRef.current !== "idle") return;
    phaseRef.current = "fading-in";
    setPhase("fading-in");
    startParticles();
    setTimeout(() => {
      if (phaseRef.current !== "fading-in") return;
      phaseRef.current = "active";
      setPhase("active");
      runAnimation();
    }, 900);
  }, [startParticles, runAnimation]);

  // ── Konami code + ESC ──────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const p = phaseRef.current;
        if (p === "fading-in" || p === "active") close();
        return;
      }
      if (e.key === KONAMI[konamiIdx.current]) {
        konamiIdx.current++;
        if (konamiIdx.current === KONAMI.length) {
          konamiIdx.current = 0;
          trigger();
        }
      } else {
        konamiIdx.current = e.key === KONAMI[0] ? 1 : 0;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, trigger]);

  // ── Mobile: triple-tap anywhere on page ────────────────────────────────────
  useEffect(() => {
    const onTouch = () => {
      tapCount.current += 1;
      clearTimeout(tapTimer.current);
      if (tapCount.current >= 3) {
        tapCount.current = 0;
        trigger();
        return;
      }
      tapTimer.current = setTimeout(() => {
        tapCount.current = 0;
      }, 550);
    };
    window.addEventListener("touchend", onTouch, { passive: true });
    return () => {
      window.removeEventListener("touchend", onTouch);
      clearTimeout(tapTimer.current);
    };
  }, [trigger]);

  if (phase === "idle") return null;

  const overlayVisible = mounted && phase !== "fading-out";

  return (
    <>
      <style>{`
        @keyframes vm-letter-drop {
          0%   { transform: translateY(-90px) scaleY(1.5); opacity: 0; }
          52%  { transform: translateY(10px) scaleY(0.87); opacity: 1; }
          70%  { transform: translateY(-4px) scaleY(1.06); }
          86%  { transform: translateY(2px) scaleY(0.98); }
          100% { transform: translateY(0) scaleY(1); opacity: 1; }
        }
        .vm-letter {
          display: inline-block;
          opacity: 0;
        }
        .vm-letter--in {
          opacity: 1;
          animation: vm-letter-drop 0.52s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        @keyframes vm-ring-expand {
          0%   { transform: translate(-50%, -50%) scale(0.02); opacity: 0.65; }
          100% { transform: translate(-50%, -50%) scale(1); opacity: 0; }
        }
        .vm-ring {
          position: absolute;
          left: 50%; top: 50%;
          width: 220vmax; height: 220vmax;
          border-radius: 50%;
          border: 1px solid ${RED}55;
          animation: vm-ring-expand 4.8s ease-out infinite;
          pointer-events: none;
        }

        @keyframes vm-ticker-scroll {
          from { transform: translateX(0); }
          to   { transform: translateX(-50%); }
        }
        .vm-ticker-track {
          display: flex;
          width: max-content;
          animation: vm-ticker-scroll 26s linear infinite;
        }

        .vm-close {
          position: absolute;
          top: 1.25rem; right: 1.25rem;
          width: 44px; height: 44px;
          border-radius: 50%;
          border: 1.5px solid ${CREAM}55;
          background: rgba(0,0,0,0.4);
          color: ${CREAM}cc;
          font-size: 1.35rem;
          line-height: 1;
          cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: border-color 0.2s ease, color 0.2s ease, background 0.2s ease;
          z-index: 2;
        }
        .vm-close:hover {
          border-color: ${CREAM};
          color: ${CREAM};
          background: rgba(255,255,255,0.08);
        }
      `}</style>

      {/* ── Full-viewport overlay ── */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Chase Master"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 9999,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          background:
            "radial-gradient(ellipse at 50% 50%, #1d0000 0%, #000000 68%)",
          opacity: overlayVisible ? 1 : 0,
          transition: `opacity ${phase === "fading-out" ? "0.72s" : "0.85s"} ease`,
        }}
      >
        {/* Canvas particles (behind everything) */}
        <canvas
          ref={canvasRef}
          style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
        />

        {/* Slow radial pulse rings */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            overflow: "hidden",
            pointerEvents: "none",
          }}
        >
          {[0, 1, 2, 3].map(i => (
            <div
              key={i}
              className="vm-ring"
              style={{ animationDelay: `${i * 1.2}s` }}
            />
          ))}
        </div>

        {/* Close button */}
        <button className="vm-close" onClick={close} aria-label="Close Virat Mode">
          ×
        </button>

        {/* ── Main content ── */}
        <div
          style={{
            position: "relative",
            zIndex: 1,
            textAlign: "center",
            padding: "2rem 1.5rem",
            maxWidth: "100vw",
            width: "100%",
          }}
        >
          {/* "VIRAT MODE" — letter by letter */}
          <div style={{ lineHeight: 0.88, marginBottom: "2.5rem", display: "flex", flexWrap: "nowrap", justifyContent: "center", alignItems: "flex-end", overflow: "hidden" }}>
            {LETTERS.map((letter, i) => (
              <span
                key={i}
                className={
                  revealed[i] ? "vm-letter vm-letter--in" : "vm-letter"
                }
                style={{
                  fontFamily: "var(--font-playfair), Georgia, serif",
                  fontWeight: 900,
                  fontSize: "clamp(2rem, 9.5vw, 9rem)",
                  color: LETTER_COLORS[i],
                  letterSpacing: "-0.01em",
                  textShadow: `0 0 80px ${LETTER_COLORS[i]}40, 0 0 25px ${LETTER_COLORS[i]}25`,
                  flexShrink: 0,
                }}
              >
                {letter === " " ? " " : letter}
              </span>
            ))}
          </div>

          {/* Stats ticker */}
          <div
            style={{
              overflow: "hidden",
              borderTop: `1px solid ${RED}30`,
              borderBottom: `1px solid ${RED}30`,
              padding: "0.5rem 0",
              marginBottom: "3rem",
              opacity: showStats ? 1 : 0,
              transition: "opacity 0.65s ease",
            }}
          >
            <div className="vm-ticker-track">
              {[...STATS, ...STATS].map((stat, i) => (
                <span
                  key={i}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    fontFamily: "var(--font-inter), system-ui, sans-serif",
                    fontSize: "12px",
                    letterSpacing: "0.22em",
                    textTransform: "uppercase",
                    color: GOLD,
                    whiteSpace: "nowrap",
                    padding: "0 1.8rem",
                  }}
                >
                  {stat}
                  <span
                    style={{
                      marginLeft: "1.8rem",
                      color: `${RED}90`,
                      fontSize: "9px",
                    }}
                  >
                    ◆
                  </span>
                </span>
              ))}
            </div>
          </div>

          {/* Quote + SVG underline */}
          <div
            style={{
              opacity: showQuote ? 1 : 0,
              transform: showQuote ? "translateY(0)" : "translateY(22px)",
              transition: "opacity 0.9s ease, transform 0.9s ease",
            }}
          >
            <p
              style={{
                fontFamily: "var(--font-playfair), Georgia, serif",
                fontStyle: "italic",
                fontSize: "clamp(1.3rem, 3.8vw, 2.5rem)",
                color: CREAM,
                margin: "0 0 0.85rem",
                textShadow: `0 0 40px ${CREAM}12`,
              }}
            >
              &ldquo;I bleed red and gold&rdquo;
            </p>

            <div style={{ display: "flex", justifyContent: "center" }}>
              <svg
                viewBox="0 0 400 22"
                aria-hidden
                style={{ width: "min(480px, 88vw)", overflow: "visible" }}
              >
                <path
                  d="M 0 11 Q 200 20 400 11"
                  fill="none"
                  stroke={GOLD}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  style={{
                    strokeDasharray: 404,
                    strokeDashoffset: showLine ? 0 : 404,
                    transition:
                      "stroke-dashoffset 1.35s cubic-bezier(0.4, 0, 0.2, 1)",
                    filter: `drop-shadow(0 0 6px ${GOLD}55)`,
                  }}
                />
              </svg>
            </div>
          </div>
        </div>

        {/* ESC hint */}
        <p
          style={{
            position: "absolute",
            bottom: "1.25rem",
            left: "50%",
            transform: "translateX(-50%)",
            fontFamily: "var(--font-inter), system-ui, sans-serif",
            fontSize: "11px",
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            color: `${CREAM}70`,
            whiteSpace: "nowrap",
            pointerEvents: "none",
            zIndex: 1,
          }}
        >
          Press <strong style={{ color: CREAM, fontWeight: 600 }}>ESC</strong> or tap <strong style={{ color: CREAM, fontWeight: 600 }}>×</strong> to go back
        </p>
      </div>
    </>
  );
}
