"use client";

import { faDate, faDigits } from "@/lib/competition";
import { getFingerprint } from "@/lib/fingerprint";
import type { CompetitionInfo, RegisterPayload, SessionPayload } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, ShieldCheck, UserRound, Users, PartyPopper, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";

interface RegisterCardProps {
  comp: CompetitionInfo;
  onRegistered: (s: SessionPayload) => void;
}

export default function RegisterCard({ comp, onRegistered }: RegisterCardProps) {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    const trimmed = name.trim();
    if (trimmed.length < 3) {
      setError("نام و نام خانوادگی را کامل وارد کنید.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const fingerprint = await getFingerprint();
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed, fingerprint }),
      });
      const data = (await res.json()) as RegisterPayload & { error?: string };
      if (!res.ok) {
        setError(data.error || "ثبت‌نام انجام نشد؛ دوباره تلاش کنید.");
        return;
      }
      onRegistered(data);
    } catch {
      setError("خطای شبکه؛ اتصال اینترنت را بررسی کنید.");
    } finally {
      setLoading(false);
    }
  }

  const closed = comp.phase === "after";

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-30px" }}
      transition={{ duration: 0.55, ease: "easeOut" }}
      className="rounded-3xl border bg-card p-5 shadow-sm sm:p-6"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pine text-gold">
          <UserRound className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-extrabold text-pine">
            {closed ? "ثبت‌نام پایان یافت" : "ثبت‌نام مسابقه"}
          </h2>
          <p className="text-xs text-muted-foreground">با نام و نام خانوادگی واقعی خود ثبت‌نام کنید</p>
        </div>
        <span className="mr-auto flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-pine">
          <Users className="h-3.5 w-3.5" />
          {faDigits(comp.participantCount)} شرکت‌کننده
        </span>
      </div>

      {closed ? (
        <div className="mt-5 rounded-2xl bg-muted p-4 text-center text-sm text-muted-foreground">
          مسابقه به پایان رسیده است؛ نتایج نهایی در جدول لیدربرد قابل مشاهده است.
        </div>
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="reg-name" className="mb-2 block text-sm font-bold">
              نام و نام خانوادگی
            </label>
            <Input
              id="reg-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              placeholder="مثلاً: زهرا محمدی"
              autoComplete="off"
              disabled={loading}
              className="h-12 rounded-2xl bg-white text-[15px]"
            />
          </div>

          {error && (
            <Alert variant="destructive" className="rounded-2xl">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-2xl bg-pine text-[15px] font-extrabold text-gold hover:bg-pine-2"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <PartyPopper className="h-5 w-5" />}
            {loading ? "در حال ثبت‌نام..." : "ثبت‌نام و ورود به مسابقه"}
          </Button>

          <ul className="space-y-1.5 rounded-2xl bg-parch/70 p-3.5 text-[12px] leading-6 text-foreground/75">
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-3" />
              ثبت‌نام فقط <b>یک‌بار</b> ممکن است؛ نام شما در کل مسابقه قفل می‌شود.
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-3" />
              روی هر <b>دستگاه</b> و هر <b>شبکه (IP)</b> فقط یک حساب پذیرفته می‌شود.
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-3" />
              {comp.phase === "before" ? (
                <>
                  مسابقه از <b>{faDate(comp.startAt)}</b> ساعت <b>۶:۰۰ صبح</b> آغاز می‌شود؛ متن اول همان موقع باز
                  می‌شود و هر روز رأس ۶ صبح متن جدید می‌آید.
                </>
              ) : (
                <>
                  مسابقه در جریان است؛ روزهای گذشته بدون امتیازند و از فردا می‌توانید در چالش روزانه شرکت کنید.
                </>
              )}
            </li>
          </ul>
        </form>
      )}
    </motion.section>
  );
}
