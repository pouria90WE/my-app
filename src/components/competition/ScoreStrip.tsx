"use client";

import { DAY_MS, DAY_NAMES_FA, faDate, faDigits } from "@/lib/competition";
import type { AttemptDTO, CompetitionInfo } from "@/lib/types";
import { CheckCircle2, CircleDashed, MinusCircle, Hourglass } from "lucide-react";

interface ScoreStripProps {
  attempts: AttemptDTO[];
  comp: CompetitionInfo;
}

type DayState = "done" | "missed" | "today" | "upcoming";

export default function ScoreStrip({ attempts, comp }: ScoreStripProps) {
  const byDay = new Map<number, AttemptDTO>();
  for (const a of attempts) byDay.set(a.day, a);

  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
      {Array.from({ length: comp.totalDays }, (_, i) => i + 1).map((d) => {
        const attempt = byDay.get(d);
        let state: DayState;
        if (attempt) state = "done";
        else if (comp.phase === "after" || d < comp.dayNumber) state = "missed";
        else if (comp.phase === "during" && d === comp.dayNumber) state = "today";
        else state = "upcoming";

        const date = faDate(comp.startAt + (d - 1) * DAY_MS, { day: "numeric", month: "long" });
        const dayName = DAY_NAMES_FA[d - 1];

        let cls = "";
        let scoreEl: React.ReactNode = null;
        let bottom = date;

        if (state === "done") {
          cls = "bg-gradient-to-br from-pine to-pine-2 text-white ring-1 ring-pine-2/60";
          const score = attempt?.score ?? 0;
          scoreEl = (
            <div className="flex items-baseline justify-center gap-1">
              <span className="tabular text-xl font-extrabold text-gold">{faDigits(score)}</span>
              <span className="text-[9px] text-emerald-100/70">از ۶</span>
            </div>
          );
        } else if (state === "today") {
          cls = "bg-gold-soft text-pine ring-2 ring-gold";
          scoreEl = (
            <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-gold-deep">
              <Hourglass className="h-3 w-3" />
              در انتظار
            </div>
          );
        } else if (state === "missed") {
          cls = "bg-muted text-muted-foreground";
          scoreEl = (
            <div className="flex items-center justify-center gap-1 text-[10px]">
              <MinusCircle className="h-3 w-3" />۰
            </div>
          );
          bottom = "از دست رفت";
        } else {
          cls = "border border-dashed border-border bg-white/50 text-muted-foreground";
          scoreEl = (
            <div className="flex items-center justify-center gap-1 text-[10px]">
              <CircleDashed className="h-3 w-3" />—
            </div>
          );
        }

        return (
          <div
            key={d}
            className={`rounded-xl px-1.5 py-2.5 text-center transition-all ${cls}`}
            title={`روز ${faDigits(d)} — ${dayName} ${date}`}
          >
            <div className="text-[10px] font-bold opacity-80">روز {faDigits(d)}</div>
            <div className="mt-1">{scoreEl}</div>
            <div className="mt-1 text-[9px] leading-3 opacity-70">{state === "done" ? date : bottom}</div>
          </div>
        );
      })}
    </div>
  );
}
