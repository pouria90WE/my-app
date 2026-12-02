"use client";

import { faDigits } from "./competition";

/**
 * رندر متن مسابقه روی canvas به صورت «تصویر»:
 * - قابل انتخاب/کپی نیست (هیچ متن DOM وجود ندارد)
 * - واترمارک نام شرکت‌کننده روی تصویر حک می‌شود
 */

export interface RenderOpts {
  width: number;
  day: number;
  watermark: string;
}

let fontsPromise: Promise<void> | null = null;

/** اطمینان از لود شدن فونت وزیرمتن قبل از رندر (با fallback) */
export function ensurePersianFonts(): Promise<void> {
  if (!fontsPromise) {
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    if (!fonts || typeof fonts.load !== "function") {
      fontsPromise = Promise.resolve();
    } else {
      fontsPromise = Promise.race([
        Promise.all([
          fonts.load('400 17px "Vazirmatn"'),
          fonts.load('700 17px "Vazirmatn"'),
          fonts.load('800 17px "Vazirmatn"'),
        ]).then(() => undefined),
        new Promise<void>((resolve) => setTimeout(resolve, 1600)),
      ]).catch(() => undefined);
    }
  }
  return fontsPromise;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function renderTextToCanvas(canvas: HTMLCanvasElement, text: string, opts: RenderOpts): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(260, Math.min(Math.floor(opts.width), 720));
  const padX = 24;
  const padTop = 28;
  const padBottom = 42;
  const fontSize = width < 420 ? 15.5 : 17;
  const lineHeight = Math.round(fontSize * 2.1);
  const mainFont = `${fontSize}px "Vazirmatn", Tahoma, sans-serif`;

  ctx.font = mainFont;
  ctx.direction = "rtl";
  const lines = wrapLines(ctx, text, width - padX * 2);

  const height = Math.ceil(padTop + lines.length * lineHeight + padBottom);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // پس‌زمینه کاغذی
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, "#fcf8ec");
  grad.addColorStop(1, "#f1eddc");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // واترمارک مورب نام شرکت‌کننده
  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = "#173b32";
  ctx.font = `bold ${fontSize + 1}px "Vazirmatn", Tahoma, sans-serif`;
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.translate(width / 2, height / 2);
  ctx.rotate((-24 * Math.PI) / 180);
  const wm = opts.watermark.slice(0, 40);
  const stepX = 170;
  const stepY = 84;
  for (let y = -height; y < height * 1.6; y += stepY) {
    for (let x = -width; x < width * 1.6; x += stepX) {
      ctx.fillText(wm, x, y);
    }
  }
  ctx.restore();

  // متن اصلی
  ctx.font = mainFont;
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#20332d";
  lines.forEach((line, i) => {
    ctx.fillText(line, width - padX, padTop + i * lineHeight);
  });

  // پاورقی تصویر
  const footY = height - padBottom + 10;
  ctx.font = `${fontSize - 3.5}px "Vazirmatn", Tahoma, sans-serif`;
  ctx.fillStyle = "rgba(23,59,50,0.6)";
  ctx.textAlign = "right";
  ctx.fillText(`متن اختصاصی روز ${faDigits(opts.day)} | ${wm}`, width - padX, footY);
  ctx.fillStyle = "rgba(23,59,50,0.42)";
  ctx.textAlign = "left";
  ctx.fillText("غیرقابل کپی", padX, footY);
}

/** شمارش حروف درست از ابتدای متن (برای نمایش زنده حین تایپ) */
export function livePrefixCount(typed: string, target: string): number {
  const norm = (s: string) =>
    s
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/\u064A/g, "\u06CC")
      .replace(/\u0643/g, "\u06A9")
      .replace(/[\u200C\u200D\u200E\u200F\uFEFF]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  const a = norm(typed);
  const b = norm(target);
  let count = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i] === b[i]) count++;
    else break;
  }
  return count;
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${faDigits(String(m).padStart(2, "0"))}:${faDigits(String(s).padStart(2, "0"))}`;
}
