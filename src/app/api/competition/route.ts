import { db } from "@/lib/db";
import { competitionInfo, finalizeExpiredAttempts } from "@/lib/competition-server";

export const dynamic = "force-dynamic";

export async function GET() {
  await finalizeExpiredAttempts();
  const count = await db.participant.count();
  return Response.json(competitionInfo(count));
}
