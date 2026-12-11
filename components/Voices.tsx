"use client";

import { useEffect, useState } from "react";
import s from "./sections.module.css";

const SEED = [
  "Once an RCB fan, always an RCB fan",
  "2025, finally, finally, finally",
  "Two in a row, and I was there for both",
  "Chinnaswamy is my home",
  "The 2016 final still hurts",
  "Kohli's hundreds keep us alive",
  "ABD, you legend",
  "Gayle storm, 2011",
  "Chahal's googly is pure magic",
  "Ee sala namma sala",
  "No team in the world like RCB",
];

/** One voice at a time. A crowd is made of them. */
export default function Voices() {
  const [voices, setVoices] = useState(SEED);
  const [i, setI] = useState(0);
  const [text, setText] = useState("");

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setI((n) => (n + 1) % voices.length), 4200);
    return () => clearTimeout(t);
  }, [i, voices]);

  return (
    <section aria-label="The 12th Man Speaks" className={`${s.section} ${s.voices}`}>
      <div aria-hidden="true" className={s.light} />
      <h2 className="sr-only">From the stands</h2>
      <p key={`${i}-${voices[i]}`} className={s.voice}>
        {voices[i]}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const v = text.trim();
          if (!v) return;
          setVoices((list) => [...list.slice(0, i + 1), v, ...list.slice(i + 1)]);
          setI(i + 1);
          setText("");
        }}
      >
        <label htmlFor="voice">Add yours</label>
        <input id="voice" value={text} maxLength={90} onChange={(e) => setText(e.target.value)} autoComplete="off" />
        <button>Say it</button>
      </form>
    </section>
  );
}
