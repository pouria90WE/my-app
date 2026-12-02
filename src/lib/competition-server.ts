import { db } from "@/lib/db";
import { publicCode } from "@/lib/server-utils";
import {
  ATTEMPT_LIMIT_MS,
  COMPETITION_END_UTC,
  COMPETITION_START_UTC,
  SUBMIT_GRACE_MS,
  TOTAL_DAYS,
  getDayNumber,
  getPhase,
} from "./competition";
import type { AttemptDTO, CompetitionInfo, SessionPayload } from "@/lib/types";
import type { Attempt, Participant } from "@prisma/client";

export type ParticipantWithAttempts = Participant & { attempts: Attempt[] };

export function competitionInfo(count: number): CompetitionInfo {
  const now = Date.now();
  return {
    now,
    startAt: COMPETITION_START_UTC,
    endAt: COMPETITION_END_UTC,
    dayNumber: getDayNumber(now),
    phase: getPhase(now),
    participantCount: count,
    attemptLimitMs: ATTEMPT_LIMIT_MS,
    totalDays: TOTAL_DAYS,
  };
}

/** بستن خودکار تلاش‌های رهاشده/منقضی‌شده با امتیاز صفر */
export async function finalizeExpiredAttempts(): Promise<void> {
  const cutoff = new Date(Date.now() - ATTEMPT_LIMIT_MS - SUBMIT_GRACE_MS);
  try {
    await db.attempt.updateMany({
      where: { submittedAt: null, startedAt: { lt: cutoff } },
      data: {
        submittedAt: new Date(),
        score: 0,
        similarity: 0,
        elapsedMs: ATTEMPT_LIMIT_MS,
        typedLen: 0,
      },
    });
  } catch {
    // غیربحرانی
  }
}

export function attemptToDTO(a: Attempt): AttemptDTO {
  return {
    day: a.day,
    score: a.score ?? 0,
    similarity: a.similarity ?? 0,
    elapsedMs: a.elapsedMs ?? 0,
    submittedAt: (a.submittedAt ?? a.startedAt).toISOString(),
  };
}

export function toSessionPayload(p: ParticipantWithAttempts, count: number): SessionPayload {
  const attempts: AttemptDTO[] = p.attempts
    .filter((a) => a.submittedAt !== null)
    .sort((a, b) => a.day - b.day)
    .map(attemptToDTO);
  return {
    ok: true,
    token: p.token,
    participant: {
      name: p.nameDisplay,
      code: publicCode(p.id),
      joinOrder: p.joinOrder,
      createdAt: p.createdAt.toISOString(),
    },
    attempts,
    competition: competitionInfo(count),
  };
}
