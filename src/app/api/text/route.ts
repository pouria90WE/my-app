import { db } from "@/lib/db";
import { finalizeExpiredAttempts } from "@/lib/competition-server";
import { ATTEMPT_LIMIT_MS, TOTAL_DAYS, getDayNumber, getPhase, textIndexFor } from "@/lib/competition";
import { TEXTS } from "@/lib/texts";
import { isUniqueViolation, jsonError } from "@/lib/server-utils";
import { z } from "zod";
import type { Attempt } from "@prisma/client";
import type { TextPayload } from "@/lib/types";

const schema = z.object({ token: z.string().min(10).max(80) });

export async function POST(req: Request) {
  const now = Date.now();
  const phase = getPhase(now);
  const day = getDayNumber(now);
  if (day < 1 || day > TOTAL_DAYS) {
    return jsonError(
      phase === "before"
        ? "چالش هنوز شروع نشده است؛ مسابقه از پنج‌شنبه ۱۲ آذر ساعت ۶ صبح آغاز می‌شود."
        : "مسابقه به پایان رسیده است.",
      403,
      phase === "before" ? "NOT_STARTED" : "ENDED"
    );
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
  if (!participant) return jsonError("نشست نامعتبر است؛ دوباره وارد شوید.", 401, "BAD_TOKEN");

  await finalizeExpiredAttempts();

  let attempt: Attempt | null = await db.attempt.findUnique({
    where: { participantId_day: { participantId: participant.id, day } },
  });

  if (attempt?.submittedAt) {
    return jsonError("امتیاز این روز قبلاً ثبت شده است.", 403, "DONE");
  }

  if (!attempt) {
    try {
      attempt = await db.attempt.create({ data: { participantId: participant.id, day } });
    } catch (e) {
      if (isUniqueViolation(e)) {
        attempt = await db.attempt.findUnique({
          where: { participantId_day: { participantId: participant.id, day } },
        });
        if (!attempt) return jsonError("خطای سرور؛ دوباره تلاش کنید.", 500);
        if (attempt.submittedAt) return jsonError("امتیاز این روز قبلاً ثبت شده است.", 403, "DONE");
      } else {
        return jsonError("خطای سرور؛ دوباره تلاش کنید.", 500);
      }
    }
  }

  const startedAtMs = attempt.startedAt.getTime();
  const remainingMs = Math.max(0, ATTEMPT_LIMIT_MS - (now - startedAtMs));
  const text = TEXTS[textIndexFor(participant.joinOrder, day)];

  const payload: TextPayload = {
    ok: true,
    text,
    day,
    startedAt: startedAtMs,
    remainingMs,
  };
  return Response.json(payload);
}
