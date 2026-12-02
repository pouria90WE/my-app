import { db } from "@/lib/db";
import { finalizeExpiredAttempts } from "@/lib/competition-server";
import { TOTAL_DAYS } from "@/lib/competition";
import { publicCode } from "@/lib/server-utils";
import type { LeaderRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  await finalizeExpiredAttempts();

  const participants = await db.participant.findMany({
    include: { attempts: { where: { submittedAt: { not: null } } } },
    orderBy: { createdAt: "asc" },
  });

  const scored = participants.map((p) => {
    const perDay: (number | null)[] = Array.from({ length: TOTAL_DAYS }, () => null);
    let total = 0;
    let totalElapsedMs = 0;
    let attemptsCount = 0;
    for (const a of p.attempts) {
      if (a.day >= 1 && a.day <= TOTAL_DAYS) perDay[a.day - 1] = a.score ?? 0;
      total += a.score ?? 0;
      totalElapsedMs += a.elapsedMs ?? 0;
      attemptsCount += 1;
    }
    return {
      name: publicCode(p.id), // فقط کد؛ نام واقعی عمومی نیست
      total,
      perDay,
      totalElapsedMs,
      attemptsCount,
      joinedAt: p.createdAt.getTime(),
    };
  });

  // رتبه‌بندی: امتیاز بیشتر ← زمان کمتر ← ثبت‌نام زودتر
  scored.sort((x, y) => {
    if (y.total !== x.total) return y.total - x.total;
    const xe = x.attemptsCount > 0;
    const ye = y.attemptsCount > 0;
    if (xe && ye) {
      if (x.totalElapsedMs !== y.totalElapsedMs) return x.totalElapsedMs - y.totalElapsedMs;
    } else if (xe !== ye) {
      return xe ? -1 : 1;
    }
    return x.joinedAt - y.joinedAt;
  });

  const rows: LeaderRow[] = scored.slice(0, 200).map((r, i) => ({
    rank: i + 1,
    name: r.name,
    total: r.total,
    perDay: r.perDay,
    totalElapsedMs: r.totalElapsedMs,
    attemptsCount: r.attemptsCount,
  }));

  const perDayCounts = Array.from({ length: TOTAL_DAYS }, () => 0);
  let submissions = 0;
  for (const r of scored) {
    submissions += r.attemptsCount;
    for (let d = 0; d < TOTAL_DAYS; d++) {
      if (r.perDay[d] !== null) perDayCounts[d] += 1;
    }
  }

  return Response.json({
    updatedAt: Date.now(),
    rows,
    participantCount: participants.length,
    submissions,
    perDayCounts,
  });
}
