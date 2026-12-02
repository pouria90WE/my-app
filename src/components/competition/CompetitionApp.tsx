"use client";

import ChallengeCard from "./ChallengeCard";
import Countdown from "./Countdown";
import Leaderboard from "./Leaderboard";
import RegisterCard from "./RegisterCard";
import RulesCard from "./RulesCard";
import ScoreStrip from "./ScoreStrip";
import { faDate, faDigits } from "@/lib/competition";
import { getFingerprint, TOKEN_KEY } from "@/lib/fingerprint";
import type { AttemptDTO, CompetitionInfo, LeaderboardData, SessionPayload } from "@/lib/types";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { CalendarClock, ImageOff, Info, ShieldCheck, Sparkles, Trophy, Zap } from "lucide-react";
import { motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";

/** ورود نرم بخش‌ها هنگام اسکرول */
function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-30px" }}
      transition={{ duration: 0.55, delay, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const FEATURES: { icon: ReactNode; label: string }[] = [
  { icon: <ImageOff className="h-3.5 w-3.5" />, label: "متن تصویریِ غیرقابل کپی" },
  { icon: <Sparkles className="h-3.5 w-3.5" />, label: "۱۰ متن اختصاصی" },
  { icon: <Trophy className="h-3.5 w-3.5" />, label: "لیدربرد زنده" },
  { icon: <ShieldCheck className="h-3.5 w-3.5" />, label: "یک نام · یک دستگاه · یک IP" },
];

export default function CompetitionApp() {
  const [comp, setComp] = useState<CompetitionInfo | null>(null);
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [board, setBoard] = useState<LeaderboardData | null>(null);
  const [booting, setBooting] = useState(true);
  const [now, setNow] = useState<number | null>(null);
  const [refreshingBoard, setRefreshingBoard] = useState(false);
  const { toast } = useToast();

  const refreshBoard = useCallback(async () => {
    setRefreshingBoard(true);
    try {
      const r = await fetch("/api/leaderboard", { cache: "no-store" });
      if (r.ok) setBoard((await r.json()) as LeaderboardData);
    } catch {
      /* ignore */
    } finally {
      setRefreshingBoard(false);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    let token: string | undefined;
    try {
      token = localStorage.getItem(TOKEN_KEY) || undefined;
    } catch {}
    const fingerprint = await getFingerprint();
    try {
      const r = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, fingerprint }),
      });
      if (r.ok) {
        const data = (await r.json()) as SessionPayload;
        try {
          localStorage.setItem(TOKEN_KEY, data.token);
        } catch {}
        setSession(data);
        setComp(data.competition);
        return;
      }
      try {
        localStorage.removeItem(TOKEN_KEY);
      } catch {}
      setSession(null);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    let alive = true;
    void (async () => {
      await refreshSession();
      try {
        const r = await fetch("/api/competition", { cache: "no-store" });
        if (r.ok && alive) setComp((await r.json()) as CompetitionInfo);
      } catch {}
      await refreshBoard();
      if (alive) {
        setBooting(false);
        setNow(Date.now());
      }
    })();
    const clock = setInterval(() => setNow(Date.now()), 1000);
    const boardTimer = setInterval(() => void refreshBoard(), 25_000);
    const compTimer = setInterval(() => {
      void (async () => {
        try {
          const r = await fetch("/api/competition", { cache: "no-store" });
          if (r.ok) setComp((await r.json()) as CompetitionInfo);
        } catch {}
      })();
    }, 60_000);
    return () => {
      alive = false;
      clearInterval(clock);
      clearInterval(boardTimer);
      clearInterval(compTimer);
    };
  }, [refreshBoard, refreshSession]);

  const handleRegistered = useCallback(
    (data: SessionPayload) => {
      try {
        localStorage.setItem(TOKEN_KEY, data.token);
      } catch {}
      setSession(data);
      setComp(data.competition);
      void refreshBoard();
      toast({
        title: "ثبت‌نام با موفقیت انجام شد",
        description: `سلام ${data.participant.name}! کارنامه‌ی مسابقه‌ات آماده است.`,
      });
    },
    [refreshBoard, toast]
  );

  const handleSubmitted = useCallback(
    (a: AttemptDTO) => {
      setSession((prev) => {
        if (!prev) return prev;
        const rest = prev.attempts.filter((x) => x.day !== a.day);
        const attempts = [...rest, a].sort((x, y) => x.day - y.day);
        return { ...prev, attempts };
      });
      void refreshBoard();
    },
    [refreshBoard]
  );

  const nowMs = now ?? comp?.now ?? Date.now();
  const phase = comp?.phase ?? "before";
  const dayNumber = comp?.dayNumber ?? 0;
  const totalScore = session ? session.attempts.reduce((s, a) => s + (a.score ?? 0), 0) : 0;
  const maxTotal = (comp?.totalDays ?? 7) * 6;
  const todayAttempt =
    session && dayNumber >= 1 && dayNumber <= (comp?.totalDays ?? 7)
      ? session.attempts.find((a) => a.day === dayNumber) ?? null
      : null;

  return (
    <div className="flex min-h-screen flex-col bg-[linear-gradient(165deg,#edf1ea_0%,#f7f4e9_50%,#edf1ea_100%)]">
      {/* هدر / هیرو */}
      <header className="px-4 pt-6 sm:pt-8">
        <div className="mx-auto w-full max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-pine via-pine-2 to-pine px-5 py-7 text-white shadow-2xl sm:px-8"
          >
            {/* هاله‌های نورانی متحرک */}
            <div
              aria-hidden
              className="animate-aurora pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-gold/15 blur-3xl"
            />
            <div
              aria-hidden
              className="animate-aurora pointer-events-none absolute -bottom-28 -right-16 h-80 w-80 rounded-full bg-emerald-300/10 blur-3xl"
              style={{ animationDelay: "-6s" }}
            />
            <div
              aria-hidden
              className="animate-float-y pointer-events-none absolute left-1/3 top-8 h-2 w-2 rounded-full bg-gold/60"
            />
            <div
              aria-hidden
              className="animate-float-y pointer-events-none absolute right-1/4 top-1/2 h-1.5 w-1.5 rounded-full bg-gold/40"
              style={{ animationDelay: "-2.4s" }}
            />
            <div
              aria-hidden
              className="animate-float-y pointer-events-none absolute left-1/5 bottom-10 h-2.5 w-2.5 rounded-full bg-white/25"
              style={{ animationDelay: "-3.8s" }}
            />

            <div className="relative">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <motion.span
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25, duration: 0.5 }}
                  className="rounded-full bg-gold/15 px-3 py-1.5 text-[11px] font-bold text-gold ring-1 ring-gold/30 backdrop-blur-sm"
                >
                  مسابقه فرهنگی ـ دانشجویی هیئت دانشگاه
                </motion.span>
                {session && (
                  <motion.span
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.35, duration: 0.5 }}
                    className="rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white ring-1 ring-white/20 backdrop-blur-sm"
                  >
                    سلام، {session.participant.name}
                    <span className="mr-2 font-mono tracking-wider text-gold" dir="ltr">
                      کد شما: {session.participant.code}
                    </span>
                  </motion.span>
                )}
              </div>
              <h1 className="mt-4 flex items-center gap-2.5 text-3xl font-extrabold sm:text-4xl">
                <motion.span
                  initial={{ rotate: -30, scale: 0.4, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  transition={{ delay: 0.3, type: "spring", stiffness: 220, damping: 12 }}
                  className="animate-ring-pulse flex h-11 w-11 items-center justify-center rounded-2xl bg-gold text-pine shadow-lg"
                >
                  <Zap className="h-6 w-6" />
                </motion.span>
                <span className="gold-shimmer">چالش سرعت عمل</span>
              </h1>
              <p className="mt-3 max-w-md text-[13px] leading-7 text-emerald-100/85">
                ۷ روز، ۷ متن اختصاصی به‌صورت تصویر غیرقابل کپی؛ هر روز فقط یک تلاش با حداکثر{" "}
                <b className="text-gold">۶ امتیاز</b> و جدول لیدربرد زنده.
              </p>

              {/* ویژگی‌ها */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55, duration: 0.5 }}
                className="mt-4 flex flex-wrap gap-1.5"
              >
                {FEATURES.map((f) => (
                  <span
                    key={f.label}
                    className="flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-bold text-emerald-50/90 ring-1 ring-white/15 backdrop-blur-sm"
                  >
                    {f.icon}
                    {f.label}
                  </span>
                ))}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.65, duration: 0.55 }}
                className="mt-6"
              >
                {phase === "before" && comp && now !== null && (
                  <div>
                    <Countdown target={comp.startAt} now={nowMs} label="شمارش معکوس تا شروع مسابقه" />
                    <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[12px] font-bold text-emerald-100/80">
                      <CalendarClock className="h-3.5 w-3.5 text-gold" />
                      انتشار اولین متن: {faDate(comp.startAt)} — ساعت ۶:۰۰ صبح
                    </p>
                  </div>
                )}
                {phase === "during" && comp && now !== null && (
                  <div>
                    <Countdown
                      target={comp.endAt}
                      now={nowMs}
                      label={`شمارش معکوس تا پایان مسابقه — روز ${faDigits(dayNumber)} از ${faDigits(comp.totalDays)}`}
                    />
                    <div className="mx-auto mt-4 max-w-sm">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10 ring-1 ring-white/15">
                        <motion.div
                          className="h-full rounded-full bg-gradient-to-l from-gold-soft via-gold to-gold-deep"
                          initial={{ width: 0 }}
                          animate={{
                            width: `${Math.min(
                              100,
                              Math.max(0, ((nowMs - comp.startAt) / (comp.endAt - comp.startAt)) * 100)
                            ).toFixed(1)}%`,
                          }}
                          transition={{ duration: 0.8, ease: "easeOut" }}
                        />
                      </div>
                    </div>
                  </div>
                )}
                {phase === "after" && (
                  <div className="mx-auto max-w-sm rounded-2xl bg-white/10 p-4 text-center ring-1 ring-white/15 backdrop-blur-sm">
                    <p className="text-sm font-bold text-gold">مسابقه به پایان رسید</p>
                    <p className="mt-1 text-[12px] text-emerald-100/80">
                      نتایج نهایی در جدول لیدربرد ثبت شده است.
                    </p>
                  </div>
                )}
              </motion.div>
            </div>
          </motion.div>
        </div>
      </header>

      {/* بدنه */}
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 pb-12 pt-6">
        {booting || !comp || now === null ? (
          <div className="space-y-5">
            <Skeleton className="h-44 w-full rounded-3xl" />
            <Skeleton className="h-64 w-full rounded-3xl" />
            <Skeleton className="h-80 w-full rounded-3xl" />
          </div>
        ) : (
          <>
            {session ? (
              <section className="space-y-5">
                {/* کارنامه من */}
                <Reveal>
                  <div className="rounded-3xl border bg-card p-5 shadow-sm sm:p-6">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pine text-gold shadow-md">
                        <Sparkles className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="text-lg font-extrabold text-pine">کارنامه من</h2>
                        <p className="text-xs text-muted-foreground">امتیاز روزانه‌ی شما در ۷ روز مسابقه</p>
                      </div>
                      <motion.span
                        key={totalScore}
                        initial={{ scale: 1.25 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 300, damping: 15 }}
                        className="mr-auto rounded-2xl bg-pine px-4 py-2 text-center text-white shadow-md"
                      >
                        <span className="block text-[10px] text-emerald-100/70">مجموع امتیاز</span>
                        <span className="tabular text-xl font-extrabold text-gold">
                          {faDigits(totalScore)}
                          <span className="text-xs text-emerald-100/70"> از {faDigits(maxTotal)}</span>
                        </span>
                      </motion.span>
                    </div>
                    <div className="mt-4">
                      <ScoreStrip attempts={session.attempts} comp={comp} />
                    </div>
                  </div>
                </Reveal>

                {/* چالش روز */}
                {phase === "during" && dayNumber >= 1 && dayNumber <= comp.totalDays && (
                  <Reveal delay={0.08}>
                    <ChallengeCard
                      key={dayNumber}
                      token={session.token}
                      participantName={session.participant.name}
                      comp={comp}
                      existingAttempt={todayAttempt}
                      onSubmitted={handleSubmitted}
                      onSessionRefresh={refreshSession}
                    />
                  </Reveal>
                )}
                {phase === "before" && (
                  <Reveal delay={0.08}>
                    <div className="rounded-3xl border bg-card p-6 text-center shadow-sm">
                      <motion.span
                        animate={{ y: [0, -6, 0] }}
                        transition={{ repeat: Infinity, duration: 2.4, ease: "easeInOut" }}
                        className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/15 text-gold-deep"
                      >
                        <CalendarClock className="h-6 w-6" />
                      </motion.span>
                      <h2 className="mt-3 text-base font-extrabold text-pine">
                        ثبت‌نام شما انجام شد؛ منتظر شروع بمان
                      </h2>
                      <p className="mx-auto mt-2 max-w-md text-[13px] leading-6 text-muted-foreground">
                        اولین چالش روز <b>{faDate(comp.startAt)}</b> ساعت <b>۶:۰۰ صبح</b> باز می‌شود. متن روز
                        به‌صورت تصویر اختصاصی نمایش داده می‌شود، پس دقیق سر وقت برگرد.
                      </p>
                    </div>
                  </Reveal>
                )}
                {phase === "after" && (
                  <Reveal delay={0.08}>
                    <div className="rounded-3xl border bg-card p-6 text-center shadow-sm">
                      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-pine text-gold">
                        <Info className="h-6 w-6" />
                      </span>
                      <h2 className="mt-3 text-base font-extrabold text-pine">مسابقه پایان یافت</h2>
                      <p className="mx-auto mt-2 max-w-md text-[13px] leading-6 text-muted-foreground">
                        مجموع امتیاز شما: <b className="text-pine">{faDigits(totalScore)}</b> از{" "}
                        {faDigits(maxTotal)} — رتبه‌ی نهایی در جدول لیدربرد قابل مشاهده است.
                      </p>
                    </div>
                  </Reveal>
                )}
              </section>
            ) : (
              <Reveal>
                <RegisterCard comp={comp} onRegistered={handleRegistered} />
              </Reveal>
            )}

            <Leaderboard
              board={board}
              myName={session?.participant.code}
              onRefresh={() => void refreshBoard()}
              refreshing={refreshingBoard}
            />

            <RulesCard comp={comp} />
          </>
        )}
      </main>

      {/* فوتر چسبان */}
      <footer className="footer-safe mt-auto bg-pine text-center">
        <div className="mx-auto w-full max-w-3xl px-4 py-4">
          <p className="text-[12px] font-bold text-gold">چالش سرعت عمل · مسابقه ۷ روزه هیئت دانشگاه</p>
          <p className="mt-1 text-[10px] leading-5 text-emerald-100/60">
            امتیازدهی بر پایه دقت تایپ · یک حساب برای هر نفر/دستگاه/شبکه · متن‌ها تصویری و اختصاصی هر شرکت‌کننده
          </p>
        </div>
      </footer>
    </div>
  );
}
