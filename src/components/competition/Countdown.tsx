"use client";

import { AnimatePresence, motion } from "framer-motion";

import { faDigits } from "@/lib/competition";

type Tone = "dark" | "light";

interface CountdownProps {
  target: number;
  now: number;
  label: string;
  tone?: Tone;
}

const TONE_STYLES: Record<
  Tone,
  { label: string; cell: string; digit: string; unit: string; footer: string }
> = {
  dark: {
    label: "text-emerald-100/85 text-[13px]",
    cell: "rounded-2xl bg-white/10 px-1 py-2.5 text-center backdrop-blur-sm ring-1 ring-white/15",
    digit: "tabular text-xl font-extrabold text-gold sm:text-2xl",
    unit: "text-[10px] text-emerald-100/80",
    footer: "text-emerald-100/60",
  },
  light: {
    label: "text-pine font-bold text-[12px]",
    cell: "rounded-2xl bg-white/80 px-1 py-2 text-center shadow-sm ring-1 ring-gold/40",
    digit: "tabular text-lg font-extrabold text-pine sm:text-xl",
    unit: "text-[10px] text-muted-foreground",
    footer: "text-muted-foreground",
  },
};

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export default function Countdown({ target, now, label, tone = "dark" }: CountdownProps) {
  const styles = TONE_STYLES[tone];

  // اگر target یا now نامعتبر باشند، صفر نمایش داده می‌شود
  const rawDiff = target - now;
  const diff = Number.isFinite(rawDiff) ? Math.max(0, rawDiff) : 0;
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  const secs = Math.floor((diff % 60_000) / 1000);
  const totalSecs = Math.floor(diff / 1000);

  const cells = [
    { key: "days", value: faDigits(days), unit: "روز", flip: false },
    { key: "hours", value: faDigits(pad2(hours)), unit: "ساعت", flip: false },
    { key: "mins", value: faDigits(pad2(mins)), unit: "دقیقه", flip: true },
    { key: "secs", value: faDigits(pad2(secs)), unit: "ثانیه", flip: true },
  ];

  return (
    <div dir="ltr" className="mx-auto w-full max-w-sm">
      <p className={`mb-2 text-center ${styles.label}`} dir="rtl">
        {label}
      </p>
      <div className="grid grid-cols-4 gap-2" dir="rtl">
        {cells.map((cell) => (
          <div
            key={cell.key}
            className={`${styles.cell}${cell.key === "secs" ? " animate-ring-pulse rounded-2xl" : ""}`}
          >
            <div className={`relative flex items-center justify-center ${styles.digit}`}>
              {cell.flip ? (
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={cell.value}
                    initial={{ y: -14, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 14, opacity: 0 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                  >
                    {cell.value}
                  </motion.span>
                </AnimatePresence>
              ) : (
                cell.value
              )}
            </div>
            <div className={`mt-0.5 ${styles.unit}`}>{cell.unit}</div>
          </div>
        ))}
      </div>
      <p className={`mt-2 text-center text-[11px] ${styles.footer}`} dir="rtl">
        معادل {totalSecs.toLocaleString("fa-IR")} ثانیه
      </p>
    </div>
  );
}
