"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

const GOLD = "#C8102E";
const RED = "#C8102E";
const CREAM = "#F5F0E8";

interface FanMessage {
  id: number;
  text: string;
}

const SEED_TEXTS = [
  "Ee Sala Cup Namde 🔥",
  "Virat forever our captain ❤️",
  "2016 finals still hurts 💔",
  "ABD you legend 🙏",
  "Chinnaswamy is my home 🏟️",
  "Once an RCB fan, always an RCB fan",
  "Gayle Storm 2011 ⚡",
  "We don't win but we never stop 💪",
  "The red army never surrenders",
  "Kohli's 100s keep us alive 🏏",
  "RCB till I die ❤️",
  "Maxwell the Big Show 🎪",
  "Chahal's googly is pure magic ✨",
  "2025, finally, finally, finally 🏆",
  "Siraj's yorker in crunch time 🎯",
  "Play Bold. Always. Forever.",
  "Ee sala namma sala 🎉",
  "De Villiers 360 forever 🔄",
  "Padikkal, the future is bright 🌟",
  "No team in the world like RCB 🔴",
];

const INITIAL_MESSAGES: FanMessage[] = SEED_TEXTS.map((text, i) => ({
  id: i + 1,
  text,
}));

const SPEEDS = [0.4, 0.6, 0.8];

function distribute(
  msgs: FanMessage[]
): [FanMessage[], FanMessage[], FanMessage[]] {
  const cols: [FanMessage[], FanMessage[], FanMessage[]] = [[], [], []];
  msgs.forEach((m, i) => cols[i % 3].push(m));
  return cols;
}

interface ScrollColumnProps {
  messages: FanMessage[];
  speed: number;
  glowingIds: Set<number>;
  latestId: number | null;
}

function ScrollColumn({
  messages,
  speed,
  glowingIds,
  latestId,
}: ScrollColumnProps) {
  const innerRef = useRef<HTMLDivElement>(null);
  const scrollY = useRef(0);
  const rafRef = useRef<number>();

  useLayoutEffect(() => {
    let running = true;
    const tick = () => {
      if (!running) return;
      const el = innerRef.current;
      if (el) {
        const half = el.scrollHeight / 2;
        if (half > 0) {
          scrollY.current += speed;
          if (scrollY.current >= half) scrollY.current = 0;
          el.style.transform = `translateY(-${scrollY.current}px)`;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      running = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // speed is constant; intentionally omitting from deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const renderCard = (msg: FanMessage, prefix: string) => {
    const glowing = glowingIds.has(msg.id);
    const isLatest = latestId === msg.id;
    return (
      <div
        key={`${prefix}-${msg.id}`}
        className="fm-card"
        style={{
          background: "#12100E",
          border: "1px solid rgba(255,255,255,0.07)",
          borderLeftWidth: "2px",
          borderLeftStyle: "solid",
          borderLeftColor: isLatest ? GOLD : "rgba(200,16,46,0.35)",
          padding: "20px 28px",
          marginBottom: "8px",
          borderRadius: "2px",
          boxShadow: glowing
            ? `0 0 22px 3px ${GOLD}50, 0 0 8px 1px ${GOLD}30`
            : "0 0 0 transparent",
          transition:
            "box-shadow 0.65s ease, border-left-color 1s ease",
        }}
      >
        <p
          style={{
            fontFamily: "var(--font-inter), system-ui, sans-serif",
            fontSize: "0.875rem",
            lineHeight: 1.75,
            color: glowing ? CREAM : `${CREAM}b0`,
            margin: 0,
            transition: "color 0.65s ease",
          }}
        >
          {msg.text}
        </p>
      </div>
    );
  };

  return (
    <div style={{ flex: 1, overflow: "hidden", minWidth: 0 }}>
      <div ref={innerRef}>
        {messages.map((m) => renderCard(m, "a"))}
        {messages.map((m) => renderCard(m, "b"))}
      </div>
    </div>
  );
}

export default function FanMessagesWall() {
  const [columns, setColumns] = useState<
    [FanMessage[], FanMessage[], FanMessage[]]
  >(() => distribute(INITIAL_MESSAGES));
  const [glowingIds, setGlowingIds] = useState<Set<number>>(new Set());
  const [latestId, setLatestId] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const nextId = useRef(INITIAL_MESSAGES.length + 1);
  const columnsRef = useRef(columns);

  useEffect(() => {
    columnsRef.current = columns;
  }, [columns]);

  // Random gold glow spotlight
  useEffect(() => {
    const pulse = () => {
      const all = columnsRef.current.flat();
      if (!all.length) return;
      const msg = all[Math.floor(Math.random() * all.length)];
      setGlowingIds((prev) => new Set([...prev, msg.id]));
      setTimeout(() => {
        setGlowingIds((prev) => {
          const next = new Set(prev);
          next.delete(msg.id);
          return next;
        });
      }, 1800);
    };

    // Stagger two simultaneous spotlights slightly
    const t1 = setInterval(pulse, 2800);
    const t2 = setTimeout(() => {
      pulse();
      setInterval(pulse, 3400);
    }, 1200);

    return () => {
      clearInterval(t1);
      clearTimeout(t2);
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    const id = nextId.current++;
    const msg: FanMessage = { id, text };
    const colIdx = Math.floor(Math.random() * 3) as 0 | 1 | 2;
    setColumns((prev) => {
      const next: [FanMessage[], FanMessage[], FanMessage[]] = [
        [...prev[0]],
        [...prev[1]],
        [...prev[2]],
      ];
      next[colIdx] = [...next[colIdx], msg];
      return next;
    });
    setLatestId(id);
    // Gold border fades back to red after 3s
    setTimeout(() => setLatestId(null), 3000);
    setInput("");
  };

  return (
    <>
      <style>{`
        @keyframes fm-card-in {
          from { opacity: 0; transform: translateY(5px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .fm-card {
          animation: fm-card-in 0.45s ease forwards;
        }
        .fm-input {
          background: #12100E;
          border: 1px solid rgba(255,255,255,0.1);
          color: ${CREAM};
          font-family: var(--font-inter), system-ui, sans-serif;
          font-size: 14px;
          padding: 13px 18px;
          flex: 1;
          outline: none;
          border-radius: 2px;
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
          min-width: 0;
        }
        .fm-input::placeholder {
          color: ${CREAM}30;
        }
        .fm-input:focus {
          border-color: ${GOLD}80;
          box-shadow: 0 0 0 2px ${GOLD}20;
        }
        .fm-submit {
          background: ${RED};
          color: #fff;
          font-family: var(--font-mono), Consolas, monospace;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          padding: 13px 28px;
          border: none;
          cursor: pointer;
          border-radius: 2px;
          transition: transform 0.18s ease, box-shadow 0.18s ease;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .fm-submit:hover {
          background: #d13a30;
        }
        .fm-submit:active {
          background: #8f1b16;
        }
      `}</style>

      <section
        style={{ backgroundColor: "#0C0A09" }}
        aria-label="The 12th Man Speaks"
        className="relative w-full overflow-hidden"
      >
        <div
          className="relative mx-auto max-w-site px-6 md:px-10"
          style={{ paddingTop: "min(12vh, 120px)", paddingBottom: "min(12vh, 120px)" }}
        >
          {/* ── Heading ── */}
          <span
            className="mb-5 inline-block uppercase"
            style={{
              fontFamily: "var(--font-mono), Consolas, monospace",
              fontSize: "0.72rem",
              letterSpacing: "0.3em",
              color: "#C8102E",
            }}
          >
            CH.08 · The Twelfth Man
          </span>
          <h2
            className="font-playfair font-black text-[#F5F0E8]"
            style={{ fontSize: "clamp(2.8rem, 7.5vw, 5.8rem)", lineHeight: 0.95, letterSpacing: "-0.02em" }}
          >
            You are the <span style={{ fontStyle: "italic", color: RED }}>difference</span>.
          </h2>
          <p
            className="mt-4 font-inter"
            style={{ fontSize: "0.875rem", lineHeight: 1.75, color: `${CREAM}60` }}
          >
            A million voices. One colour. Forever red.
          </p>

          {/* ── Scrolling wall ── */}
          <div
            className="mt-12"
            style={{ position: "relative", height: "560px" }}
          >
            {/* Top vignette */}
            <div
              aria-hidden
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: "90px",
                background:
                  "linear-gradient(to bottom, #0C0A09 0%, transparent 100%)",
                zIndex: 2,
                pointerEvents: "none",
              }}
            />
            {/* Bottom vignette */}
            <div
              aria-hidden
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                height: "90px",
                background:
                  "linear-gradient(to top, #0C0A09 0%, transparent 100%)",
                zIndex: 2,
                pointerEvents: "none",
              }}
            />

            {/* Three columns */}
            <div
              style={{
                display: "flex",
                gap: "10px",
                height: "100%",
              }}
            >
              {([0, 1, 2] as const).map((i) => (
                <ScrollColumn
                  key={i}
                  messages={columns[i]}
                  speed={SPEEDS[i]}
                  glowingIds={glowingIds}
                  latestId={latestId}
                />
              ))}
            </div>
          </div>

          {/* ── Divider ── */}
          <div
            style={{
              height: "1px",
              background: `linear-gradient(90deg, transparent, ${RED}30 30%, ${RED}30 70%, transparent)`,
              marginTop: "3rem",
            }}
          />

          {/* ── Input form ── */}
          <div className="mt-8">
            <p
              style={{
                fontFamily: "var(--font-mono), Consolas, monospace",
                fontSize: "0.65rem",
                letterSpacing: "0.24em",
                textTransform: "uppercase",
                color: "#C8102E",
                marginBottom: "10px",
              }}
            >
              Add your voice
            </p>
            <form
              onSubmit={handleSubmit}
              style={{ display: "flex", gap: "8px", maxWidth: "600px" }}
            >
              <input
                className="fm-input"
                type="text"
                placeholder="Ee sala cup namde..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={120}
                aria-label="Your fan message"
              />
              <button type="submit" className="fm-submit">
                Send
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
