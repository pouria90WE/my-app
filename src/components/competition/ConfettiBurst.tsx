"use client";

import { useEffect, useRef } from "react";

interface ConfettiBurstProps {
  /** با هر افزایش از صفر به بالا، یک رگبار پیکان‌های کاغذی شلیک می‌شود */
  trigger: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rotation: number;
  spin: number;
  born: number;
}

const PALETTE: readonly string[] = [
  "#d8b66a",
  "#a9893f",
  "#f5ecd7",
  "#173b32",
  "#28604d",
  "#3b7d63",
  "#ffffff",
];

const GRAVITY = 0.18;
const FADE_START_MS = 1400;
const LIFE_MS = 2300;
const MAX_RUN_MS = 2600;
const FADE_SPAN_MS = LIFE_MS - FADE_START_MS; // ۹۰۰ میلی‌ثانیه محو شدن

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export default function ConfettiBurst({ trigger }: ConfettiBurstProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  // بوم هم‌اندازه‌ی ویوپورت (× dpr)؛ رسم در پیکسل CSS
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      ctx.scale(dpr, dpr);
    };

    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useEffect(() => {
    if (trigger <= 0) return; // مونت اولیه با trigger = 0 نادیده گرفته می‌شود

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // لغو حلقه‌ی قبلی پیش از شلیک جدید
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    ctx.scale(dpr, dpr);

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const startTs = performance.now();
    const particles: Particle[] = [];

    // دو توپ از گوشه‌های پایین: مجموعاً ~۱۳۰ ذره (۶۵ از هر سمت)
    for (let i = 0; i < 65; i += 1) {
      const leftAngle = (-60 + rand(-12, 12)) * (Math.PI / 180);
      const leftSpeed = rand(9, 16);
      particles.push({
        x: vw * 0.06,
        y: vh,
        vx: Math.cos(leftAngle) * leftSpeed,
        vy: Math.sin(leftAngle) * leftSpeed,
        w: rand(5, 10),
        h: rand(8, 16),
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        rotation: rand(0, Math.PI * 2),
        spin: rand(-0.15, 0.15),
        born: startTs,
      });

      const rightAngle = (-120 + rand(-12, 12)) * (Math.PI / 180);
      const rightSpeed = rand(9, 16);
      particles.push({
        x: vw * 0.94,
        y: vh,
        vx: Math.cos(rightAngle) * rightSpeed,
        vy: Math.sin(rightAngle) * rightSpeed,
        w: rand(5, 10),
        h: rand(8, 16),
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        rotation: rand(0, Math.PI * 2),
        spin: rand(-0.15, 0.15),
        born: startTs,
      });
    }

    // ~۳۰ ذره‌ی باران از مرکز لبه‌ی بالا با سرعت کم
    for (let i = 0; i < 30; i += 1) {
      particles.push({
        x: vw * 0.5 + rand(-vw * 0.15, vw * 0.15),
        y: rand(-30, 0),
        vx: rand(-1, 1),
        vy: rand(1.5, 3.5),
        w: rand(5, 10),
        h: rand(8, 16),
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        rotation: rand(0, Math.PI * 2),
        spin: rand(-0.15, 0.15),
        born: startTs,
      });
    }

    const drawFrame = (t: number) => {
      ctx.clearRect(0, 0, vw, vh);
      let alive = 0;

      for (const p of particles) {
        const age = t - p.born;
        if (age >= LIFE_MS) continue;

        p.vy += GRAVITY;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.995;
        p.rotation += p.spin;

        const alpha = Math.min(1, Math.max(0, 1 - (age - FADE_START_MS) / FADE_SPAN_MS));
        if (alpha <= 0) continue;

        alive += 1;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }

      // پایان حلقه: همه‌ی ذره‌ها مرده‌اند یا سقف زمان گذشته است
      if (alive === 0 || t - startTs >= MAX_RUN_MS) {
        ctx.clearRect(0, 0, vw, vh);
        rafRef.current = null;
        return;
      }
      rafRef.current = requestAnimationFrame(drawFrame);
    };

    rafRef.current = requestAnimationFrame(drawFrame);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [trigger]);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-[60]" />;
}
