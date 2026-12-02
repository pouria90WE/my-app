import { db } from "@/lib/db";
import { TOTAL_DAYS } from "@/lib/competition";
import { clientIp, jsonError, publicCode } from "@/lib/server-utils";
import { timingSafeEqual } from "crypto";

export const dynamic = "force-dynamic";

// محدودیت حدس رمز: ۸ تلاش اشتباه در ۱۰ دقیقه برای هر IP
const fails = new Map<string, { n: number; t: number }>();

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function POST(req: Request) {
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    return jsonError("ADMIN_PASSWORD روی سرور تنظیم نشده است.", 500);
  }

  const ip = clientIp(req);
  const rec = fails.get(ip);
  if (rec && Date.now() - rec.t < 10 * 60_000 && rec.n >= 8) {
    return jsonError("تلاش زیاد؛ چند دقیقه بعد دوباره امتحان کنید.", 429);
  }

  let password = "";
  try {
    const body = (await req.json()) as { password?: string };
    password = String(body.password ?? "");
  } catch {
    return jsonError("درخواست نامعتبر است.", 400);
  }

  if (!safeEqual(password, adminPassword)) {
    const cur = rec && Date.now() - rec.t < 10 * 60_000 ? rec : { n: 0, t: Date.now() };
    fails.set(ip, { n: cur.n + 1, t: cur.t });
    return jsonError("رمز اشتباه است.", 401);
  }
  fails.delete(ip);

  const participants = await db.participant.findMany({
    include: { attempts: { where: { submittedAt: { not: null } } } },
    orderBy: { joinOrder: "asc" },
  });

  const rows = participants.map((p) => {
    const perDay: (number | null)[] = Array.from({ length: TOTAL_DAYS }, () => null);
    let total = 0;
    for (const a of p.attempts) {
      if (a.day >= 1 && a.day <= TOTAL_DAYS) perDay[a.day - 1] = a.score ?? 0;
      total += a.score ?? 0;
    }
    return {
      code: publicCode(p.id),
      name: p.nameDisplay,
      total,
      perDay,
      joinedAt: p.createdAt.toISOString(),
    };
  });

  return Response.json({ rows, totalDays: TOTAL_DAYS });
}
