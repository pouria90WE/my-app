import { db } from "@/lib/db";
import { attemptToDTO, finalizeExpiredAttempts } from "@/lib/competition-server";
import { ATTEMPT_LIMIT_MS, SUBMIT_GRACE_MS, TOTAL_DAYS, getDayNumber, textIndexFor } from "@/lib/competition";
import { prefixSimilarity, scoreFromSimilarity } from "@/lib/scoring";
import { jsonError } from "@/lib/server-utils";
import { TEXTS } from "@/lib/texts";
import { z } from "zod";

const schema = z.object({
  token: z.string().min(10).max(80),
  typed: z.string().max(6000),
});

export async function POST(req: Request) {
  const now = Date.now();
  const day = getDayNumber(now);
  if (day < 1 || day > TOTAL_DAYS) {
    return jsonError("خارج از بازه‌ی مسابقه هستید.", 403, "CLOSED");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("درخواست نامعتبر است.", 400);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError("اطلاعات ارسالی معتبر نیست.", 400);

  const participant = await db.participant.findUnique({ where: { token: parsed.data.token } });
  if (!participant) return jsonError("نشست نامعتبر است.", 401, "BAD_TOKEN");

  await finalizeExpiredAttempts();

  const attempt = await db.attempt.findUnique({
    where: { participantId_day: { participantId: participant.id, day } },
  });
  if (!attempt) {
    return jsonError("چالش این روز شروع نشده است.", 400, "NO_ATTEMPT");
  }
  if (attempt.submittedAt) {
    return jsonError("امتیاز این روز قبلاً ثبت شده و قطعی است.", 409, "DONE");
  }

  const rawElapsed = now - attempt.startedAt.getTime();

  // ثبت دیرهنگام (بیشتر از مهلت + ارفاق شبکه) → تلاش منقضی = امتیاز صفر
  if (rawElapsed > ATTEMPT_LIMIT_MS + SUBMIT_GRACE_MS) {
    const expired = await db.attempt.update({
      where: { id: attempt.id },
      data: { submittedAt: new Date(now), score: 0, similarity: 0, elapsedMs: ATTEMPT_LIMIT_MS, typedLen: 0 },
    });
    return Response.json({ ok: true, expired: true, attempt: attemptToDTO(expired) });
  }

  const target = TEXTS[textIndexFor(participant.joinOrder, day)];
  const typed = parsed.data.typed.slice(0, 6000);
  const sim = prefixSimilarity(typed, target);
  const score = scoreFromSimilarity(sim);
  const elapsedMs = Math.min(Math.max(rawElapsed, 1000), ATTEMPT_LIMIT_MS);

  const updated = await db.attempt.update({
    where: { id: attempt.id },
    data: {
      submittedAt: new Date(now),
      score,
      similarity: sim,
      elapsedMs,
      typedLen: typed.length,
    },
  });

  return Response.json({ ok: true, expired: false, attempt: attemptToDTO(updated) });
}
