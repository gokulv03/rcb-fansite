"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  colorIndex: number;
}

// Ember color palette — deep crimson through to white-hot core (single-red system)
const COLORS = [
  "#7A1015",
  "#C8102E",
  "#C8102E",
  "#E04038",
  "#E04038",
  "#F2A9A2",
  "#F5F0E8",
  "#FFFFFF",
  "#FFF8F0",
];

const MAX_PARTICLES = 350;

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

export default function EmberCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const spawn = (x: number, y: number, count: number) => {
      const particles = particlesRef.current;
      if (particles.length >= MAX_PARTICLES) return;
      const toAdd = Math.min(count, MAX_PARTICLES - particles.length);
      for (let i = 0; i < toAdd; i++) {
        const maxLife = rand(45, 85);
        particles.push({
          x: x + rand(-8, 8),
          y: y + rand(-8, 8),
          vx: rand(-0.7, 0.7),
          vy: rand(-2.8, -0.9),
          life: maxLife,
          maxLife,
          size: rand(1.5, 4.2),
          colorIndex: Math.floor(Math.random() * COLORS.length),
        });
      }
    };

    let lastX = -9999;
    let lastY = -9999;

    // Embers are a warm/dark-only effect — suppress them over light
    // (editorial) sections so gold sparks never drift onto cream.
    const overLight = (x: number, y: number) =>
      !!document.elementFromPoint(x, y)?.closest('[data-theme="light"]');

    const onMouseMove = (e: MouseEvent) => {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 4) return;
      lastX = e.clientX;
      lastY = e.clientY;
      if (overLight(e.clientX, e.clientY)) return;
      spawn(e.clientX, e.clientY, Math.min(6, Math.ceil(dist / 8) + 2));
    };

    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      if (overLight(t.clientX, t.clientY)) return;
      spawn(t.clientX, t.clientY, 3);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("touchmove", onTouchMove, { passive: true });

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const particles = particlesRef.current;

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= 1;

        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        const progress = p.life / p.maxLife; // 1 → 0 as particle ages
        const size = p.size * progress;

        p.x += p.vx;
        p.y += p.vy;
        // slight upward acceleration (like rising heat)
        p.vy -= 0.012;
        // horizontal drift
        p.vx += rand(-0.04, 0.04);
        p.vx *= 0.98;

        const color = COLORS[p.colorIndex];

        // Outer glow
        ctx.save();
        ctx.globalAlpha = progress * 0.55;
        ctx.shadowColor = color;
        ctx.shadowBlur = size * 5;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
        ctx.fill();

        // Bright core — white-hot when young, dims to color
        const coreColor = progress > 0.6 ? "#FFFFFF" : color;
        ctx.globalAlpha = progress * 0.9;
        ctx.shadowBlur = 0;
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, size * 0.38, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-50 pointer-events-none"
      aria-hidden="true"
    />
  );
}
