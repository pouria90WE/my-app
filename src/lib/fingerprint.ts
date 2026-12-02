"use client";

/**
 * اثر انگشت دستگاه (ترکیب ویژگی‌های مرورگر + اثر انگشت canvas)
 * برای اعمال محدودیت «یک دستگاه، یک ثبت‌نام».
 */

function canvasSignal(): string {
  try {
    const c = document.createElement("canvas");
    c.width = 280;
    c.height = 70;
    const ctx = c.getContext("2d");
    if (!ctx) return "nocanvas";
    ctx.textBaseline = "top";
    ctx.font = "16px Vazirmatn, Tahoma, sans-serif";
    ctx.fillStyle = "#173b32";
    ctx.fillText("چالش سرعت عمل ۱۲۳ abg", 4, 6);
    ctx.fillStyle = "rgba(216,182,106,0.85)";
    ctx.fillRect(24, 34, 110, 14);
    ctx.strokeStyle = "#28604d";
    ctx.beginPath();
    ctx.arc(230, 40, 20, 0, Math.PI * 1.5);
    ctx.stroke();
    const url = c.toDataURL();
    return url.slice(-72);
  } catch {
    return "nocanvas";
  }
}

let cached: Promise<string> | null = null;

export function getFingerprint(): Promise<string> {
  if (cached) return cached;
  cached = (async () => {
    const nav = navigator as Navigator & { deviceMemory?: number };
    const raw = [
      nav.userAgent,
      nav.language,
      (nav.languages || []).join(","),
      `${screen.width}x${screen.height}x${screen.colorDepth}`,
      String(window.devicePixelRatio),
      String(nav.hardwareConcurrency ?? ""),
      String(nav.deviceMemory ?? ""),
      String(nav.maxTouchPoints ?? 0),
      Intl.DateTimeFormat().resolvedOptions().timeZone ?? "",
      canvasSignal(),
    ].join("|");
    try {
      if (crypto?.subtle) {
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
        return Array.from(new Uint8Array(buf))
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
      }
    } catch {
      /* fallback below */
    }
    let h = 2166136261;
    for (let i = 0; i < raw.length; i++) {
      h ^= raw.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `fnv${(h >>> 0).toString(16)}${raw.length.toString(16)}`;
  })();
  return cached;
}

export const TOKEN_KEY = "sar_token_v1";
