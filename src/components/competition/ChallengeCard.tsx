"use client";

import { DAY_MS, DAY_NAMES_FA, faDigits } from "@/lib/competition";
import {
  ensurePersianFonts,
  formatDuration,
  livePrefixCount,
  renderTextToCanvas,
} from "@/lib/text-image";
import type { AttemptDTO, CompetitionInfo, TextPayload } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import Countdown from "./Countdown";
import ConfettiBurst from "./ConfettiBurst";
import {
  AlarmClock,
  AlertTriangle,
  BadgeCheck,
  CheckCheck,
  Gauge,
  ImageOff,
  Flag,
  Hourglass,
  Loader2,
  Lock,
  Send,
  TimerReset,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

interface ChallengeCardProps {
  token: string;
  participantName: string;
  comp: CompetitionInfo;
  existingAttempt: AttemptDTO | null;
  onSubmitted: (a: AttemptDTO) => void;
  onSessionRefresh: () => Promise<void>;
}

type RunState = "idle" | "running" | "sending" | "done";

const LIMIT = 4 * 60 * 1000;
const RING_R = 56;
const RING_C = 2 * Math.PI * RING_R;

function scoreMessage(score: number): string {
  if (score === 6) return "بی‌نظیر! تایپ کامل و دقیق؛ بیشترین امتیاز روز.";
  if (score === 5) return "عالی بود! فقط چند خطای کوچک داشتی.";
  if (score === 4) return "خیلی خوب بود! با کمی دقت بیشتر ۶ امتیاز می‌شد.";
  if (score === 3) return "خوب بود؛ فردا قوی‌تر برگرد.";
  if (score === 2) return "بخش مهمی از متن را درست تایپ کردی.";
  if (score === 1) return "شروع خوبی بود؛ فردا بیشتر تایپ کن.";
  return "این روز متأسفانه بدون امتیاز ماند.";
}

/** شمارش تدریجی عدد برای نمایش امتیاز */
function useCountUp(target: number, durationMs = 900): number {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / durationMs);
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return v;
}

export default function ChallengeCard({
  token,
  participantName,
  comp,
  existingAttempt,
  onSubmitted,
  onSessionRefresh,
}: ChallengeCardProps) {
  const day = comp.dayNumber;
  const dayName = DAY_NAMES_FA[day - 1] ?? "";

  const [state, setState] = useState<RunState>(existingAttempt ? "done" : "idle");
  const [result, setResult] = useState<AttemptDTO | null>(existingAttempt);
  const [text, setText] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const shownScore = useCountUp(result?.score ?? 0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const areaRef = useRef<HTMLTextAreaElement | null>(null);
  const { toast } = useToast();
  const stateRef = useRef<RunState>(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // ساعت رفرش برای تایمر حالت اجرا و شمارش معکوس حالت «انجام شد»
  useEffect(() => {
    if (state !== "running" && state !== "done") return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [state]);

  const remaining = startedAt ? Math.max(0, comp.attemptLimitMs - (now - startedAt)) : comp.attemptLimitMs;

  // ذخیره‌ی موقت تایپ‌شده برای بازیابی بعد از رفرش
  useEffect(() => {
    if (state === "running") {
      try {
        sessionStorage.setItem(`sar_typed_d${day}`, typed);
      } catch {}
    }
  }, [typed, state, day]);

  const drawCanvas = useCallback(() => {
    if (!text || !canvasRef.current || !wrapRef.current) return;
    renderTextToCanvas(canvasRef.current, text, {
      width: wrapRef.current.clientWidth,
      day,
      watermark: participantName,
    });
  }, [text, day, participantName]);

  useEffect(() => {
    if (!text || state === "idle") return;
    let raf = 0;
    let ro: ResizeObserver | null = null;
    ensurePersianFonts().then(() => {
      raf = requestAnimationFrame(drawCanvas);
      if (wrapRef.current) {
        ro = new ResizeObserver(() => drawCanvas());
        ro.observe(wrapRef.current);
      }
    });
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [text, state, drawCanvas]);

  const submit = useCallback((auto: boolean) => {
    if (stateRef.current !== "running") return;
    if (!auto) {
      const ok = window.confirm(
        "امتیاز پس از ثبت، قطعی است و قابل تغییر نیست.\nمتن فعلی ثبت شود؟"
      );
      if (!ok) return;
    }
    setState("sending");
  }, []);

  // ارسال واقعی بعد از تغییر state به sending
  useEffect(() => {
    if (state !== "sending") return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, typed }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(data?.error || "ثبت امتیاز انجام نشد.");
          setState("running");
          if (data?.code === "DONE") await onSessionRefresh();
          return;
        }
        try {
          sessionStorage.removeItem(`sar_typed_d${day}`);
        } catch {}
        const attempt = data.attempt as AttemptDTO;
        setResult(attempt);
        setState("done");
        onSubmitted(attempt);
        toast({
          title: `امتیاز روز ${faDigits(day)} ثبت شد`,
          description:
            data.expired === true
              ? "مهلت تلاش به پایان رسیده بود؛ امتیاز صفر ثبت شد."
              : `شما ${faDigits(attempt.score)} امتیاز از ۶ گرفتید.`,
        });
      } catch {
        if (cancelled) return;
        setError("خطای شبکه در ثبت امتیاز؛ دوباره تلاش کنید.");
        setState("running");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [state, token, typed, day, onSessionRefresh, onSubmitted, toast]);

  // ثبت خودکار پس از اتمام زمان
  useEffect(() => {
    if (state === "running" && startedAt && remaining <= 0) {
      void submit(true);
    }
  }, [remaining, state, startedAt, submit]);

  async function start() {
    if (starting || state !== "idle") return;
    const ok = window.confirm(
      "با شروع چالش، تایمر ۴ دقیقه‌ای اجرا می‌شود و متن اختصاصی شما نمایش داده می‌شود.\nفقط یک تلاش داری؛ آماده‌ای؟"
    );
    if (!ok) return;
    setStarting(true);
    setError(null);
    try {
      const res = await fetch("/api/text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data?.code === "DONE") {
          await onSessionRefresh();
          return;
        }
        if (data?.code === "BAD_TOKEN") {
          await onSessionRefresh();
          return;
        }
        setError(data?.error || "دریافت متن انجام نشد.");
        return;
      }
      const payload = data as TextPayload;
      setText(payload.text);
      setStartedAt(payload.startedAt);
      setNow(Date.now());
      try {
        const saved = sessionStorage.getItem(`sar_typed_d${payload.day}`);
        if (saved) setTyped(saved);
      } catch {}
      setState("running");
      setTimeout(() => areaRef.current?.focus(), 350);
    } catch {
      setError("خطای شبکه؛ دوباره تلاش کنید.");
    } finally {
      setStarting(false);
    }
  }

  const prefix = useMemo(() => (text ? livePrefixCount(typed, text) : 0), [typed, text]);
  const targetLen = useMemo(() => (text ? livePrefixCount(text, text) : 0), [text]);
  const progress = targetLen > 0 ? Math.min(100, Math.round((prefix / targetLen) * 100)) : 0;
  const urgent = remaining < 30_000 && state === "running";
  const sending = state === "sending";
  const elapsedMs = startedAt ? Math.min(Math.max(0, now - startedAt), comp.attemptLimitMs) : 0;
  const cpm = elapsedMs > 8000 ? Math.round((prefix / (elapsedMs / 60_000)) * 10) / 10 : 0;

  // ================= حالت «امتیاز ثبت شد» =================
  if (state === "done" && result) {
    const simPct = Math.round((result.similarity ?? 0) * 100);
    const isLastDay = day >= comp.totalDays;
    const nextOpenAt = comp.startAt + day * DAY_MS;
    return (
      <section className="relative overflow-hidden rounded-3xl border bg-card p-5 shadow-sm sm:p-6">
        {result.score >= 4 && <ConfettiBurst trigger={confettiKey} />}
        {/* بازکردن کانفتی فقط یک‌بار در هر ورود به این حالت */}
        <ConfettiKick onKick={() => setConfettiKey((k) => k + 1)} enabled={result.score >= 4} />

        <div className="flex items-center gap-3">
          <motion.span
            initial={{ scale: 0, rotate: -40 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 14 }}
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pine text-gold shadow-md"
          >
            <BadgeCheck className="h-5 w-5" />
          </motion.span>
          <div>
            <h2 className="text-lg font-extrabold text-pine">
              چالش روز {faDigits(day)} انجام شد
            </h2>
            <p className="text-xs text-muted-foreground">{dayName} · امتیاز این روز قطعی است</p>
          </div>
          <motion.span
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.35 }}
            className="mr-auto flex items-center gap-1 rounded-full bg-gold-soft px-3 py-1.5 text-[11px] font-extrabold text-gold-deep ring-1 ring-gold/40"
          >
            <Lock className="h-3 w-3" />
            تا فردا متن جدیدی نمایش داده نمی‌شود
          </motion.span>
        </div>

        {/* حلقه امتیاز */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.5 }}
          className="mt-5 rounded-3xl bg-gradient-to-br from-pine to-pine-2 p-6 text-center text-white shadow-lg"
        >
          <p className="text-xs text-emerald-100/80">امتیاز امروز</p>
          <div className="relative mx-auto mt-2 h-36 w-36">
            <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
              <circle cx="64" cy="64" r={RING_R} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="10" />
              <motion.circle
                cx="64"
                cy="64"
                r={RING_R}
                fill="none"
                stroke={result.score >= 5 ? "#d8b66a" : result.score >= 3 ? "#e9d8a6" : "#e06c5f"}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={RING_C}
                initial={{ strokeDashoffset: RING_C }}
                animate={{ strokeDashoffset: RING_C * (1 - result.score / 6) }}
                transition={{ duration: 1.1, ease: "easeOut", delay: 0.35 }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="tabular text-4xl font-extrabold text-gold">{faDigits(shownScore)}</span>
              <span className="text-xs text-emerald-100/70">از ۶ امتیاز</span>
            </div>
          </div>
          <p className="mt-3 text-[13px] text-emerald-50/90">{scoreMessage(result.score)}</p>
        </motion.div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-parch p-3">
            <div className="tabular text-lg font-extrabold text-pine">{faDigits(simPct)}٪</div>
            <div className="text-[10px] text-muted-foreground">شباهت با متن</div>
          </div>
          <div className="rounded-2xl bg-parch p-3">
            <div className="tabular text-lg font-extrabold text-pine">
              {formatDuration(result.elapsedMs ?? 0)}
            </div>
            <div className="text-[10px] text-muted-foreground">زمان تلاش</div>
          </div>
          <div className="rounded-2xl bg-parch p-3">
            <div className="tabular text-lg font-extrabold text-pine">
              {new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" }).format(
                new Date(result.submittedAt)
              )}
            </div>
            <div className="text-[10px] text-muted-foreground">ساعت ثبت</div>
          </div>
        </div>

        {/* شمارش معکوس تا متن بعدی */}
        <div className="mt-4 rounded-2xl border border-dashed border-gold/50 bg-gold-soft/50 p-4">
          {isLastDay ? (
            <p className="flex items-center justify-center gap-1.5 text-center text-[13px] font-bold text-pine">
              <TimerReset className="h-4 w-4 text-gold-deep" />
              این آخرین روز مسابقه بود؛ نتایج نهایی در لیدربرد ثبت شد.
            </p>
          ) : (
            <>
              <p className="mb-2 flex items-center justify-center gap-1.5 text-center text-[12px] font-bold text-pine">
                <Hourglass className="h-3.5 w-3.5 text-gold-deep" />
                متن بعدی فردا ساعت ۶:۰۰ صبح باز می‌شود — تا آن موقع فقط همین نتیجه را می‌بینی:
              </p>
              <Countdown target={nextOpenAt} now={now} label="شمارش معکوس تا متن بعدی" tone="light" />
            </>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      className="rounded-3xl border bg-card p-5 shadow-sm sm:p-6"
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
    >
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gold/15 text-gold-deep">
          <Flag className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-extrabold text-pine">
            چالش روز {faDigits(day)}
            <span className="mr-2 text-sm font-medium text-muted-foreground">({dayName})</span>
          </h2>
          <p className="text-xs text-muted-foreground">متن اختصاصی شما · تصویری و غیرقابل کپی</p>
        </div>
        {state === "running" && (
          <span
            className={`mr-auto flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-extrabold tabular ${
              urgent ? "animate-pulse bg-destructive/10 text-destructive" : "bg-accent text-pine"
            }`}
          >
            <AlarmClock className="h-3.5 w-3.5" />
            {formatDuration(remaining)}
          </span>
        )}
      </div>

      {state === "idle" && (
        <div className="mt-5">
          <ul className="space-y-2 rounded-2xl bg-parch/70 p-4 text-[13px] leading-6 text-foreground/80">
            <li className="flex items-start gap-2">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-3" />
              متن به‌صورت <b>تصویر</b> نمایش داده می‌شود و قابل انتخاب/کپی نیست.
            </li>
            <li className="flex items-start gap-2">
              <AlarmClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-3" />
              مهلت تایپ: <b>۴ دقیقه</b> — پس از پایان، ثبت خودکار انجام می‌شود.
            </li>
            <li className="flex items-start gap-2">
              <CheckCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-3" />
              فقط <b>یک تلاش</b>؛ امتیاز ۰ تا ۶ بر اساس دقت تایپ محاسبه و قطعی می‌شود.
            </li>
          </ul>
          {error && (
            <Alert variant="destructive" className="mt-3 rounded-2xl">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <motion.div whileHover={{ scale: 1.015 }} whileTap={{ scale: 0.985 }}>
            <Button
              onClick={() => void start()}
              disabled={starting}
              className="mt-4 h-13 w-full rounded-2xl bg-pine py-3 text-[15px] font-extrabold text-gold shadow-lg hover:bg-pine-2"
            >
              {starting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Flag className="h-5 w-5" />}
              {starting ? "در حال آماده‌سازی..." : "شروع چالش (۴ دقیقه فرصت)"}
            </Button>
          </motion.div>
        </div>
      )}

      {state !== "idle" && (
        <div className="mt-5">
          <div
            ref={wrapRef}
            className="no-select relative overflow-hidden rounded-2xl border border-[#e3dabf] bg-[#fbf7ea] shadow-inner"
            onContextMenu={(e) => e.preventDefault()}
          >
            <canvas ref={canvasRef} className="block" draggable={false} />
            <span className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-full bg-pine/80 px-2.5 py-1 text-[10px] font-bold text-gold backdrop-blur-sm">
              <ImageOff className="h-3 w-3" />
              غیرقابل کپی
            </span>
          </div>

          {state === "running" && (
            <>
              <div className="mt-4 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                <div className={`rounded-2xl bg-parch p-2.5 ${urgent ? "ring-1 ring-destructive/40" : ""}`}>
                  <div className={`tabular text-base font-extrabold ${urgent ? "text-destructive" : "text-pine"}`}>
                    {formatDuration(remaining)}
                  </div>
                  <div className="text-[10px] text-muted-foreground">زمان باقی‌مانده</div>
                </div>
                <div className="rounded-2xl bg-parch p-2.5">
                  <div className="tabular text-base font-extrabold text-pine">{faDigits(prefix)}</div>
                  <div className="text-[10px] text-muted-foreground">حروف درست از ابتدا</div>
                </div>
                <div className="rounded-2xl bg-parch p-2.5">
                  <div className="tabular text-base font-extrabold text-pine">
                    {faDigits(cpm.toLocaleString("fa-IR", { maximumFractionDigits: 1 }))}
                  </div>
                  <div className="flex items-center justify-center gap-0.5 text-[10px] text-muted-foreground">
                    <Gauge className="h-3 w-3" />
                    حرف بر دقیقه
                  </div>
                </div>
                <div className="rounded-2xl bg-parch p-2.5">
                  <div className="tabular text-base font-extrabold text-pine">{faDigits(progress)}٪</div>
                  <div className="text-[10px] text-muted-foreground">پیشرفت متن</div>
                </div>
              </div>

              <Progress value={progress} className="mt-3 h-2 bg-muted" />

              <Textarea
                ref={areaRef}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                dir="rtl"
                maxLength={6000}
                disabled={state !== "running"}
                placeholder="متن تصویر بالا را اینجا تایپ کن..."
                className="mt-3 min-h-40 rounded-2xl bg-white text-[15px] leading-8"
                onPaste={(e) => {
                  e.preventDefault();
                  toast({ title: "چسباندن (Paste) غیرفعال است", description: "متن را با تایپ وارد کنید." });
                }}
                onDrop={(e) => e.preventDefault()}
              />

              {error && (
                <Alert variant="destructive" className="mt-3 rounded-2xl">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <motion.div whileHover={{ scale: 1.015 }} whileTap={{ scale: 0.985 }}>
                <Button
                  onClick={() => void submit(false)}
                  disabled={state !== "running"}
                  className="mt-3 h-12 w-full rounded-2xl bg-pine text-[15px] font-extrabold text-gold shadow-lg hover:bg-pine-2"
                >
                  {sending ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Send className="h-5 w-5" />
                  )}
                  {sending ? "در حال ثبت..." : "ثبت امتیاز (قطعی)"}
                </Button>
              </motion.div>
              <p className="mt-2 text-center text-[11px] text-muted-foreground">
                پس از پایان ۴ دقیقه، تایپ‌شده به‌صورت خودکار ثبت می‌شود.
              </p>
            </>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * یک‌بار در هر mount نتیجه، کانفتی را فعال می‌کند.
 * (جدا نگه‌داشتن برای جلوگیری از حلقه‌ی وابستگی‌های useEffect)
 */
function ConfettiKick({ onKick, enabled }: { onKick: () => void; enabled: boolean }) {
  useEffect(() => {
    if (enabled) onKick();
    // عمداً فقط یک‌بار در mount اجرا می‌شود
  }, []);
  return null;
}
