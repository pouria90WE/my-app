"use client";

import { faDigits } from "@/lib/competition";
import { formatDuration } from "@/lib/text-image";
import type { LeaderboardData } from "@/lib/types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import Podium from "./Podium";
import { Crown, Medal, RefreshCw, Trophy, Users } from "lucide-react";
import { motion } from "framer-motion";

interface LeaderboardProps {
  board: LeaderboardData | null;
  myName?: string;
  onRefresh: () => void;
  refreshing: boolean;
}

function dayCell(score: number | null): React.ReactNode {
  if (score === null) return <span className="text-muted-foreground/50">·</span>;
  let cls = "text-muted-foreground";
  if (score >= 5) cls = "bg-gold text-white rounded-md";
  else if (score >= 3) cls = "bg-pine-2/10 text-pine-2 rounded-md";
  else if (score >= 1) cls = "bg-pine-2/5 text-pine-3 rounded-md";
  else cls = "bg-destructive/10 text-destructive rounded-md";
  return (
    <span className={`tabular inline-flex h-6 w-6 items-center justify-center text-xs font-bold ${cls}`}>
      {faDigits(score)}
    </span>
  );
}

function rankIcon(rank: number): React.ReactNode {
  if (rank === 1) return <Crown className="h-4.5 w-4.5 text-gold-deep" aria-label="رتبه اول" />;
  if (rank === 2) return <Medal className="h-4.5 w-4.5 text-slate-400" aria-label="رتبه دوم" />;
  if (rank === 3) return <Medal className="h-4.5 w-4.5 text-amber-700" aria-label="رتبه سوم" />;
  return <span className="tabular text-xs text-muted-foreground">{faDigits(rank)}</span>;
}

export default function Leaderboard({ board, myName, onRefresh, refreshing }: LeaderboardProps) {
  const updatedAt =
    board === null
      ? null
      : new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(
          new Date(board.updatedAt)
        );

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-30px" }}
      transition={{ duration: 0.55, ease: "easeOut" }}
      className="rounded-3xl border bg-card p-5 shadow-sm sm:p-6"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gold/15 text-gold-deep">
          <Trophy className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-extrabold text-pine">جدول لیدربرد</h2>
          <p className="text-xs text-muted-foreground">
            امتیاز روزانه و مجموع هر شرکت‌کننده ·{" "}
            {updatedAt ? `آخرین به‌روزرسانی ${updatedAt}` : "در حال دریافت..."}
          </p>
        </div>
        <div className="mr-auto flex items-center gap-2">
          {board && (
            <span className="hidden items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-pine sm:flex">
              <Users className="h-3.5 w-3.5" />
              {faDigits(board.participantCount)} نفر
            </span>
          )}
          <Button
            variant="outline"
            size="icon"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="به‌روزرسانی جدول"
            className="h-9 w-9 rounded-xl"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      <div className="mt-4">
        {!board ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-11 w-full rounded-xl" />
            ))}
          </div>
        ) : board.rows.length === 0 ? (
          <div className="rounded-2xl bg-muted/60 py-10 text-center text-sm text-muted-foreground">
            هنوز امتیازی ثبت نشده است؛ اولین نفر باش!
          </div>
        ) : (
          <>
            {/* سکوی قهرمانی سه نفر برتر */}
            <Podium rows={board.rows.slice(0, 3).map((r) => ({ name: r.name, total: r.total }))} />

            <div className="custom-scroll max-h-96 overflow-auto rounded-2xl border">
              <div className="min-w-[560px]">
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-parch">
                    <TableRow className="hover:bg-parch">
                      <TableHead className="w-12 text-center">رتبه</TableHead>
                      <TableHead>شرکت‌کننده</TableHead>
                      {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                        <TableHead key={d} className="w-11 text-center" title={`روز ${faDigits(d)}`}>
                          {faDigits(d)}
                        </TableHead>
                      ))}
                      <TableHead className="w-16 text-center">مجموع</TableHead>
                      <TableHead className="w-16 text-center">زمان</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {board.rows.map((row, idx) => {
                      const mine = myName && row.name === myName;
                      return (
                        <motion.tr
                          key={`${row.rank}-${row.name}`}
                          initial={{ opacity: 0, x: 14 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: Math.min(idx * 0.04, 0.5), duration: 0.3 }}
                          className={`border-b transition-colors hover:bg-muted/40 ${
                            mine ? "bg-gold-soft/70 hover:bg-gold-soft" : ""
                          }`}
                        >
                          <TableCell className="text-center">
                            <span className="mx-auto flex h-7 w-7 items-center justify-center">
                              {rankIcon(row.rank)}
                            </span>
                          </TableCell>
                          <TableCell className="max-w-[180px] truncate font-mono font-bold tracking-wider" dir="ltr" title={row.name}>
                            {row.name}
                            {mine && <span className="mr-1.5 text-[10px] text-gold-deep">(شما)</span>}
                          </TableCell>
                          {row.perDay.map((s, i) => (
                            <TableCell key={i} className="text-center">
                              {dayCell(s)}
                            </TableCell>
                          ))}
                          <TableCell className="tabular text-center text-sm font-extrabold text-pine">
                            {faDigits(row.total)}
                          </TableCell>
                          <TableCell className="tabular text-center text-[11px] text-muted-foreground">
                            {row.attemptsCount > 0 ? formatDuration(row.totalElapsedMs) : "—"}
                          </TableCell>
                        </motion.tr>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          </>
        )}
      </div>

      <p className="mt-3 text-center text-[11px] leading-5 text-muted-foreground">
        رتبه‌بندی: امتیاز بیشتر، در صورت تساوی زمان کمتر · ستون‌های ۱ تا ۷ = امتیاز روزهای مسابقه · جدول هر ۲۵ ثانیه
        خودکار به‌روز می‌شود.
      </p>
    </motion.section>
  );
}
