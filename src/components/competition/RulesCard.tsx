"use client";

import { ATTEMPT_LIMIT_MS, faDate, faDigits } from "@/lib/competition";
import { CalendarDays, ImageOff, Gauge, Hourglass, ShieldCheck, Timer, Trophy } from "lucide-react";
import type { CompetitionInfo } from "@/lib/types";

export default function RulesCard({ comp }: { comp: CompetitionInfo | null }) {
  const rules: { icon: React.ReactNode; text: React.ReactNode }[] = [
    {
      icon: <CalendarDays className="h-4 w-4" />,
      text: (
        <>
          مسابقه <b>۷ روز کامل</b> است: از {comp ? faDate(comp.startAt) : "پنج‌شنبه"} ساعت <b>۰۶:۰۰ صبح</b> تا{" "}
          {comp ? faDate(comp.endAt) : "پنج‌شنبه بعد"} ساعت <b>۰۶:۰۰ صبح</b>؛ هر روز دقیقاً رأس ۶ صبح متن جدید باز
          می‌شود.
        </>
      ),
    },
    {
      icon: <Hourglass className="h-4 w-4" />,
      text: (
        <>
          هر روز <b>یک متن جدید</b> برای چالش باز می‌شود؛ متن هر نفر از بین ۱۰ متن رسمی، <b>اختصاصی و متفاوت</b> از
          بقیه است.
        </>
      ),
    },
    {
      icon: <ImageOff className="h-4 w-4" />,
      text: (
        <>
          متن به صورت <b>تصویر</b> نمایش داده می‌شود و <b>قابل کپی نیست</b>؛ نام شما هم روی تصویر حک می‌شود.
        </>
      ),
    },
    {
      icon: <Gauge className="h-4 w-4" />,
      text: (
        <>
          حداکثر امتیاز هر روز <b>۶</b> است؛ امتیاز بر اساس «دقت تایپ شما در همان بخشی که تایپ کرده‌اید» (برای امتیاز کامل حداقل ۷۰ نویسه لازم است): ۹۷٪+ ← ۶ امتیاز، ۹۰٪+ ← ۵،
          ۸۰٪+ ← ۴، ۶۵٪+ ← ۳، ۴۵٪+ ← ۲، ۲۵٪+ ← ۱.
        </>
      ),
    },
    {
      icon: <Timer className="h-4 w-4" />,
      text: (
        <>
          هر روز فقط <b>یک تلاش</b> با مهلت {faDigits(Math.round((comp?.attemptLimitMs ?? ATTEMPT_LIMIT_MS) / 1000))}{" "}
          ثانیه دارید؛ پس از اتمام زمان، تایپ‌شده به‌صورت خودکار ثبت می‌شود و امتیاز <b>قطعی</b> است.
        </>
      ),
    },
    {
      icon: <ShieldCheck className="h-4 w-4" />,
      text: (
        <>
          هر نفر فقط <b>با یک نام و یک‌بار</b> ثبت‌نام می‌کند؛ ثبت‌نام تکراری با کنترل <b>نام، دستگاه و IP</b> مسدود
          می‌شود.
        </>
      ),
    },
    {
      icon: <Trophy className="h-4 w-4" />,
      text: (
        <>
          رتبه‌بندی لیدربرد: اول <b>امتیاز بیشتر</b>، در صورت تساوی <b>زمان کمتر</b> و سپس ثبت‌نام زودتر. امتیاز
          روزانه‌ی همه در جدول نمایش داده می‌شود.
        </>
      ),
    },
  ];

  return (
    <section className="rounded-3xl border bg-card p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-base font-extrabold text-pine">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-pine/10 text-pine">
          <ShieldCheck className="h-4 w-4" />
        </span>
        قوانین مسابقه
      </h2>
      <ul className="mt-4 space-y-3">
        {rules.map((r, i) => (
          <li key={i} className="flex items-start gap-3 rounded-2xl bg-parch/60 p-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-pine text-gold">
              {r.icon}
            </span>
            <p className="text-[13px] leading-6 text-foreground/85">{r.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
