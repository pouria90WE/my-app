export interface CompetitionInfo {
  now: number;
  startAt: number;
  endAt: number;
  /** ۰ = قبل از شروع، ۱..۷ = روز جاری، ۸ = بعد از پایان */
  dayNumber: number;
  phase: "before" | "during" | "after";
  participantCount: number;
  attemptLimitMs: number;
  totalDays: number;
}

export interface AttemptDTO {
  day: number;
  score: number;
  similarity: number;
  elapsedMs: number;
  submittedAt: string;
}

export interface SessionPayload {
  ok: true;
  token: string;
  participant: {
    name: string;
    /** کد عمومی که دیگران در لیدربرد می‌بینند */
    code: string;
    joinOrder: number;
    createdAt: string;
  };
  attempts: AttemptDTO[];
  competition: CompetitionInfo;
}

export type RegisterPayload = SessionPayload;

export interface TextPayload {
  ok: true;
  text: string;
  day: number;
  startedAt: number;
  remainingMs: number;
}

export interface LeaderRow {
  rank: number;
  name: string;
  total: number;
  /** اندیس ۰ تا ۶ معادل روزهای ۱ تا ۷ — null یعنی شرکت نکرده */
  perDay: (number | null)[];
  totalElapsedMs: number;
  attemptsCount: number;
}

export interface LeaderboardData {
  updatedAt: number;
  rows: LeaderRow[];
  participantCount: number;
  submissions: number;
  perDayCounts: number[];
}

export interface ApiError {
  error: string;
  code?: string;
}
