"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import s from "./sections.module.css";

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
    <section aria-label="Wallpapers Vault" className={s.section}>
      <h2>Wallpapers</h2>
      <p className={s.lead}>Portrait for your phone, landscape for your desktop.</p>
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
