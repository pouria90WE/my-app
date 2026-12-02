"use client";

import { motion } from "framer-motion";
import { Crown, Medal, Sparkles, Trophy, type LucideIcon } from "lucide-react";

import { faDigits } from "@/lib/competition";

interface PodiumRow {
  name: string;
  total: number;
}

interface PodiumProps {
  /** تا ۳ ردیف، مرتب‌شده بر اساس رتبه (اندیس ۰ = رتبه اول) */
  rows: PodiumRow[];
}

type Rank = 1 | 2 | 3;

const RANK_META: Record<
  Rank,
  { badge: string; icon: LucideIcon; iconClass: string; bar: string; ordinal: string }
> = {
  1: {
    badge: "bg-gold text-white ring-gold-deep",
    icon: Crown,
    iconClass: "h-4.5 w-4.5",
    bar: "h-24 sm:h-32 bg-gradient-to-t from-gold-deep via-gold to-gold-soft border-t-2 border-gold-soft",
    ordinal: "رتبه اول",
  },
  2: {
    badge: "bg-slate-300 text-slate-700 ring-slate-400",
    icon: Medal,
    iconClass: "h-4 w-4",
    bar: "h-16 sm:h-24 bg-gradient-to-t from-pine via-pine-2 to-pine-3",
    ordinal: "رتبه دوم",
  },
  3: {
    badge: "bg-amber-200 text-amber-800 ring-amber-500/60",
    icon: Medal,
    iconClass: "h-4 w-4",
    bar: "h-12 sm:h-20 bg-gradient-to-t from-pine-2 via-pine-3 to-pine-3/70",
    ordinal: "رتبه سوم",
  },
};

const BADGE_BASE = "flex h-9 w-9 items-center justify-center rounded-full shadow-md ring-2";
const BAR_BASE = "w-16 sm:w-24 rounded-t-2xl shadow-inner";

export default function Podium({ rows }: PodiumProps) {
  const first = rows[0];
  if (!first) return null;
  const second = rows[1];
  const third = rows[2];

  // ترتیب بصری چپ به راست: رتبه دوم، رتبه اول (وسط و بلندترین)، رتبه سوم
  const columns: { rank: Rank; name: string; total: number }[] = [];
  if (second) columns.push({ rank: 2, name: second.name, total: second.total });
  columns.push({ rank: 1, name: first.name, total: first.total });
  if (third) columns.push({ rank: 3, name: third.name, total: third.total });

  return (
    <div className="rounded-3xl border bg-gradient-to-b from-parch to-white p-4 sm:p-5 mb-4">
      <p className="flex items-center gap-2 text-sm font-extrabold text-pine" dir="rtl">
        <Trophy aria-hidden className="h-4 w-4 text-gold-deep" />
        سکوی قهرمانی
        <Sparkles aria-hidden className="mr-auto h-4 w-4 text-gold-deep/70" />
      </p>
      <div dir="ltr" className="mt-3 flex items-end justify-center gap-3">
        {columns.map((col, orderIndex) => {
          const meta = RANK_META[col.rank];
          const Icon = meta.icon;
          return (
            <motion.div
              key={col.rank}
              role="group"
              aria-label={`${meta.ordinal} — ${col.name}`}
              className="flex flex-col items-center gap-1.5"
              initial={{ opacity: 0, y: 26, scale: 0.9 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 180, damping: 18, delay: orderIndex * 0.12 }}
            >
              <div
                className={`${BADGE_BASE} ${meta.badge}${col.rank === 1 ? " animate-float-y" : ""}`}
                style={col.rank === 1 ? { animationDelay: "0s" } : undefined}
              >
                <Icon aria-hidden className={meta.iconClass} />
              </div>
              <span
                className="max-w-[120px] truncate text-[13px] font-extrabold text-pine"
                title={col.name}
              >
                {col.name}
              </span>
              <span className="rounded-full bg-pine px-2.5 py-0.5 text-[11px] font-bold text-gold tabular">
                {faDigits(col.total)} امتیاز
              </span>
              <div className={`${BAR_BASE} ${meta.bar}`} />
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
