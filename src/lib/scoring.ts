/**
 * موتور امتیازدهی — فقط سمت سرور اجرا می‌شود تا امتیاز قابل دستکاری نباشد.
 * امتیاز روزانه: ۰ تا ۶ بر اساس «شباهت» متن تایپ‌شده با متن اصلی.
 */

/** یکسان‌سازی حروف عربی/فارسی، حذف اعراب، نیم‌فاصله و فاصله‌های اضافی */
export function normalizeText(s: string): string {
  return s
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // اعراب و کشیده
    .replace(/\u064A/g, "\u06CC") // ي عربی → ی
    .replace(/\u0649/g, "\u06CC") // ى → ی
    .replace(/\u0643/g, "\u06A9") // ك عربی → ک
    .replace(/\u0629/g, "\u0647") // ة → ه
    .replace(/[\u0623\u0625]/g, "\u0627") // أ إ → ا
    .replace(/[\u200C\u200D\u200E\u200F\uFEFF]/g, "") // نیم‌فاصله و کاراکترهای جهت‌دهی
    .replace(/\s+/g, " ")
    .trim();
}

/** فاصله‌ی لِوِن‌شتاین (ویرایشی) بین دو رشته */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = new Array<number>(b.length + 1);
  let curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[b.length];
}

/** شباهت تایپ کاربر با متن اصلی (۰ تا ۱) */
export function similarity(typed: string, target: string): number {
  const t = normalizeText(target);
  const n = normalizeText(typed);
  if (!t) return 0;
  if (!n) return 0;
  const dist = levenshtein(n, t);
  return Math.max(0, 1 - dist / t.length);
}

/**
 * امتیاز نهایی روز (۰ تا ۶):
 *   ۹۷٪+ شباهت → ۶ | ۹۰٪+ → ۵ | ۸۰٪+ → ۴
 *   ۶۵٪+ → ۳ | ۴۵٪+ → ۲ | ۲۵٪+ → ۱ | کمتر → ۰
 */
export function scoreFromSimilarity(sim: number): number {
  if (sim >= 0.97) return 6;
  if (sim >= 0.9) return 5;
  if (sim >= 0.8) return 4;
  if (sim >= 0.65) return 3;
  if (sim >= 0.45) return 2;
  if (sim >= 0.25) return 1;
  return 0;
}

/**
 * حداقل تعداد نویسه‌ای که برای گرفتن امتیاز کامل باید تایپ شود (برای مهلت ۳۵ ثانیه).
 * عدد را می‌توان تغییر داد: کمتر = آسان‌تر، بیشتر = سخت‌تر.
 */
export const GOAL_CHARS = 70;

/**
 * شباهت مؤثر برای مسابقه‌ی ۳۵ ثانیه‌ای (۰ تا ۱):
 *   ۱) تایپ‌شده فقط با «همان مقدار اول متن اصلی» مقایسه می‌شود (نه کل متن)
 *   ۲) دقت × پوشش: اگر کمتر از GOAL_CHARS نویسه تایپ شود، امتیاز متناسب کم می‌شود
 *      (تا با تایپ یک حرف سریع، امتیاز کامل نگیرند)
 */
export function prefixSimilarity(typed: string, target: string): number {
  const t = normalizeText(target);
  const n = normalizeText(typed).slice(0, t.length);
  if (!t || !n) return 0;
  const accuracy = Math.max(0, 1 - levenshtein(n, t.slice(0, n.length)) / n.length);
  const goal = Math.min(GOAL_CHARS, t.length);
  const coverage = Math.min(1, n.length / goal);
  return accuracy * coverage;
}
