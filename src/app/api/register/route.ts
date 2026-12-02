import { db } from "@/lib/db";
import {
  competitionInfo,
  finalizeExpiredAttempts,
  toSessionPayload,
  type ParticipantWithAttempts,
} from "@/lib/competition-server";
import { getPhase } from "@/lib/competition";
import { clientIp, isPublicIp, isUniqueViolation, jsonError, normalizeName } from "@/lib/server-utils";
import { randomUUID } from "crypto";
import { z } from "zod";

const schema = z.object({
  name: z.string().max(60),
  fingerprint: z.string().min(8).max(256),
});

export async function POST(req: Request) {
  const now = Date.now();
  if (getPhase(now) === "after") {
    return jsonError("مسابقه به پایان رسیده و ثبت‌نام بسته است.", 403, "CLOSED");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("درخواست نامعتبر است.", 400);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError("اطلاعات ارسالی معتبر نیست.", 400);

  const rawName = parsed.data.name.trim().slice(0, 60);
  const name = normalizeName(rawName);
  const fingerprint = parsed.data.fingerprint;

  if (name.length < 3) {
    return jsonError("نام و نام خانوادگی را کامل وارد کنید (حداقل ۳ نویسه).", 400, "BAD_NAME");
  }

  await finalizeExpiredAttempts();
  const ip = clientIp(req);

  // دستگاه قبلاً حساب دارد؟ → ورود خودکار به همان حساب (یک دستگاه = یک حساب)
  const sameDevice: ParticipantWithAttempts | null = await db.participant.findUnique({
    where: { fingerprint },
    include: { attempts: true },
  });
  if (sameDevice) {
    const count = await db.participant.count();
    return Response.json(toSessionPayload(sameDevice, count));
  }

  // نام تکراری؟
  const sameName = await db.participant.findUnique({ where: { name } });
  if (sameName) {
    return jsonError(
      "این نام قبلاً ثبت شده است؛ هر نفر فقط با یک نام و یک‌بار می‌تواند در مسابقه شرکت کند.",
      409,
      "NAME_TAKEN"
    );
  }

  // محدودیت IP (فقط برای IPهای عمومی واقعی)
  if (isPublicIp(ip)) {
    const sameIp = await db.participant.findFirst({ where: { ip } });
    if (sameIp) {
      return jsonError(
        "از این شبکه (IP) قبلاً ثبت‌نام انجام شده است؛ روی هر شبکه/دستگاه فقط یک‌بار ثبت‌نام مجاز است.",
        409,
        "IP_TAKEN"
      );
    }
  }

  const count = await db.participant.count();
  const token = randomUUID();

  let created: ParticipantWithAttempts;
  try {
    created = await db.participant.create({
      data: {
        name,
        nameDisplay: rawName,
        fingerprint,
        ip,
        token,
        joinOrder: count + 1,
      },
      include: { attempts: true },
    });
  } catch (e) {
    if (isUniqueViolation(e)) {
      return jsonError("ثبت‌نام تکراری است (نام یا دستگاه قبلاً ثبت شده).", 409, "DUPLICATE");
    }
    return jsonError("خطای سرور در ثبت‌نام؛ دوباره تلاش کنید.", 500);
  }

  return Response.json(toSessionPayload(created, count + 1));
}

export async function GET() {
  const count = await db.participant.count();
  return Response.json(competitionInfo(count));
}
