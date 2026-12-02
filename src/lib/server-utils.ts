import { Prisma } from "@prisma/client";
import { createHash } from "crypto";

/** استخراج IP کاربر از هدرهای درخواست (پشت گِیت‌وی/Caddy) */
export function clientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * آیا این IP یک IP عمومی واقعی است؟
 * آی‌پی‌های خصوصی/محلی (مثل محیط تست) مبنای محدودیت نیستند.
 */
export function isPublicIp(ip: string): boolean {
  if (!ip || ip === "unknown") return false;
  if (ip === "::1" || ip.startsWith("127.") || ip.startsWith("10.") || ip.startsWith("192.168.")) return false;
  if (ip.startsWith("172.")) {
    const second = Number(ip.split(".")[1]);
    if (second >= 16 && second <= 31) return false;
  }
  if (ip.includes(":")) {
    const low = ip.toLowerCase();
    if (low.startsWith("fc") || low.startsWith("fd") || low.startsWith("fe80") || low === "::1") return false;
  }
  return true;
}

/** یکسان‌سازی نام برای کنترل یکتایی (حروف عربی → فارسی، فاصله‌ها و نیم‌فاصله → فاصله) */
export function normalizeName(raw: string): string {
  return raw
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/\u064A/g, "\u06CC")
    .replace(/\u0649/g, "\u06CC")
    .replace(/\u0643/g, "\u06A9")
    .replace(/[\u200C\u200D\uFEFF]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isUniqueViolation(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}

export function jsonError(error: string, status: number, code?: string) {
  return Response.json({ error, ...(code ? { code } : {}) }, { status });
}

/**
 * کد عمومی هر شرکت‌کننده (مثل K7M2QX) — در لیدربرد به‌جای نام واقعی نشان داده می‌شود.
 * از روی شناسه‌ی داخلی ساخته می‌شود و قابل برگشت به نام نیست.
 */
export function publicCode(id: string): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // بدون حروف/اعداد شبیه هم (O/0, I/1)
  const secret = process.env.ADMIN_PASSWORD || "change-me";
  const hash = createHash("sha256").update(`${secret}:${id}`).digest();
  let out = "";
  for (let i = 0; i < 6; i++) out += alphabet[hash[i] % alphabet.length];
  return out;
}
