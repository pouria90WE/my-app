import { TEXTS } from "./texts";

/** طول مسابقه: ۷ روز کامل */
export const TOTAL_DAYS = 7;

/**
 * شروع مسابقه: پنج‌شنبه ۱۲ آذر ۱۴۰۵، ساعت ۰۶:۰۰ صبح به وقت تهران
 * (epoch = 1796265000000 → 2026-12-03T02:30:00Z)
 * (تهران = UTC+03:30 ثابت، بدون تغییر ساعت)
 */
export const COMPETITION_START_UTC = Date.UTC(2026, 11, 3, 2, 30, 0); // 2026-12-03 06:00 Tehran

export const DAY_MS = 86_400_000;

/** پایان مسابقه: پنج‌شنبه ۱۹ آذر ۱۴۰۵ ساعت ۰۶:۰۰ صبح تهران (۷ روز کامل بعد از شروع) */
export const COMPETITION_END_UTC = COMPETITION_START_UTC + TOTAL_DAYS * DAY_MS;

/** برچسب رسمی زمان انتشار/شروع مسابقه */
export const START_LABEL_FA = "پنج‌شنبه ۱۲ آذر ۱۴۰۵ — ساعت ۶:۰۰ صبح";

/** مهلت هر تلاش روزانه: ۴ دقیقه (پس از آن ثبت خودکار انجام می‌شود) */
export const ATTEMPT_LIMIT_MS = 4 * 60 * 1000;

/** ضریب ارفاق شبکه برای ثبت نهایی بعد از اتمام زمان */
export const SUBMIT_GRACE_MS = 15 * 1000;

export type Phase = "before" | "during" | "after";

export function getPhase(now: number): Phase {
  if (now < COMPETITION_START_UTC) return "before";
  if (now < COMPETITION_END_UTC) return "during";
  return "after";
}

/** ۰ = پیش از شروع، ۱ تا ۷ = شماره‌ی روز جاری مسابقه، ۸ = پس از پایان */
export function getDayNumber(now: number): number {
  if (now < COMPETITION_START_UTC) return 0;
  if (now >= COMPETITION_END_UTC) return TOTAL_DAYS + 1;
  return Math.floor((now - COMPETITION_START_UTC) / DAY_MS) + 1;
}

/**
 * متن اختصاصی هر نفر: بر اساس ترتیب ثبت‌نام و شماره‌ی روز
 * در هر روز، ۱۰ نفرِ اول هرکدام متن متفاوتی می‌گیرند.
 */
export function textIndexFor(joinOrder: number, day: number): number {
  const n = TEXTS.length;
  return ((((joinOrder - 1) + (day - 1)) % n) + n) % n;
}

export const DAY_NAMES_FA: readonly string[] = [
  "پنج‌شنبه",
  "جمعه",
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
];

/** تبدیل ارقام لاتین به فارسی */
export function faDigits(input: number | string): string {
  return String(input).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

/** قالب‌بندی تاریخ شمسی به وقت تهران */
export function faDate(epochMs: number, opts?: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("fa-IR", {
    timeZone: "Asia/Tehran",
    ...(opts ?? { weekday: "long", day: "numeric", month: "long" }),
  }).format(new Date(epochMs));
}
