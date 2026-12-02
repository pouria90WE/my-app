import { db } from "@/lib/db";
import {
  finalizeExpiredAttempts,
  toSessionPayload,
  type ParticipantWithAttempts,
} from "@/lib/competition-server";
import { jsonError } from "@/lib/server-utils";
import { z } from "zod";

const schema = z.object({
  token: z.string().max(80).optional(),
  fingerprint: z.string().max(256).optional(),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("درخواست نامعتبر است.", 400);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError("اطلاعات ارسالی معتبر نیست.", 400);

  await finalizeExpiredAttempts();

  let participant: ParticipantWithAttempts | null = null;
  if (parsed.data.token) {
    participant = await db.participant.findUnique({
      where: { token: parsed.data.token },
      include: { attempts: true },
    });
  }
  if (!participant && parsed.data.fingerprint) {
    // بازیابی حساب روی همان دستگاه (مثلاً بعد از پاک‌شدن حافظه مرورگر)
    participant = await db.participant.findUnique({
      where: { fingerprint: parsed.data.fingerprint },
      include: { attempts: true },
    });
  }

  if (!participant) {
    return jsonError("نشست فعالی یافت نشد.", 404, "NO_SESSION");
  }

  db.participant
    .update({ where: { id: participant.id }, data: { lastSeenAt: new Date() } })
    .catch(() => undefined);

  const count = await db.participant.count();
  return Response.json(toSessionPayload(participant, count));
}
