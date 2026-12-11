"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import s from "./sections.module.css";

// Painted for this site, light path by light path (desktop/art/walls). Each one
// is composed twice: tall for a phone, with room for the clock, and wide at 4K.
const PAINTED = [
  { id: "planet", title: "Red planet", line: "The match ball from low orbit, with the sun coming up at the end of the seam." },
  { id: "lights", title: "Forty thousand", line: "Every phone in the Chinnaswamy, wound round twenty-two yards." },
  { id: "namde", title: "Walking out", line: "ನಮ್ದೇ means ours. One batter, going out to prove it." },
  { id: "silk", title: "Mysore silk", line: "Crimson silk and a gold zari border, the way Karnataka dresses for a win." },
];

const WALLPAPERS = [
  { src: "/virat.jpg", title: "The Chase", wide: false },
  { src: "/redgold.jpg", title: "Red and Gold", wide: false },
  { src: "/runmachine.jpg", title: "Run Machine", wide: false },
  { src: "/king18.jpg", title: "King 18", wide: false },
  { src: "/maestro.jpg", title: "Maestro", wide: true },
  { src: "/coverdrive.jpg", title: "Cover Drive", wide: true },
  { src: "/RCB.jpg", title: "The Crest", wide: true },
  { src: "/stadium.png", title: "The Fortress", wide: true },
];

export default function Gallery() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(WALLPAPERS[0]);

  return (
    <section aria-label="Wallpapers Vault" className={`${s.section} ${s.vault}`}>
      <div aria-hidden="true" className={s.light} />
      <h2>Wallpapers</h2>
      <p className={s.lead}>Four made for this site, each in a phone and a 4K desktop cut. Then the photographs.</p>
      <ul className={s.painted}>
        {PAINTED.map((w) => (
          <li key={w.id}>
            <span aria-hidden="true">
              <Image className={s.wide} src={`/wallpapers/${w.id}-desktop.jpg`} alt="" fill quality={88} sizes="(max-width: 767px) 1px, 100vw" />
              <Image className={s.tall} src={`/wallpapers/${w.id}-phone.jpg`} alt="" fill quality={88} sizes="(max-width: 767px) 100vw, 1px" />
            </span>
            <div>
              <h3>{w.title}</h3>
              <p>{w.line}</p>
            </div>
            <p>
              <a href={`/wallpapers/${w.id}-phone.jpg`} download={`namde-${w.id}-phone.jpg`} aria-label={`${w.title} for your phone`}>
                Phone
              </a>
              <a href={`/wallpapers/${w.id}-desktop.jpg`} download={`namde-${w.id}-4k.jpg`} aria-label={`${w.title} for your desktop, 4K`}>
                Desktop 4K
              </a>
            </p>
          </li>
        ))}
      </ul>
      <ul className={s.gallery}>
        {WALLPAPERS.map((w) => (
          <li key={w.src} data-wide={w.wide}>
            <button
              aria-label={`Open ${w.title}`}
              onClick={() => {
                setOpen(w);
                dialog.current?.showModal();
              }}
            >
              <Image
                src={w.src}
                alt=""
                fill
                quality={88}
                sizes={w.wide ? "(max-width: 767px) 92vw, 46vw" : "(max-width: 767px) 46vw, 23vw"}
              />
            </button>
            <p>{w.title}</p>
          </li>
        ))}
      </ul>
      <dialog
        ref={dialog}
        className={s.viewer}
        aria-label={open.title}
        data-lenis-prevent
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- the full original, at its own size */}
        <img src={open.src} alt={open.title} />
        <div>
          <a href={open.src} download>
            Download
          </a>
          <button onClick={() => dialog.current?.close()}>Close</button>
        </div>
      </dialog>
    </section>
  );
}
