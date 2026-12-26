"use client";

import React, { useEffect } from "react";
import { ScanLine } from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface ScanWelcomeData {
  /** Changes on every confirmed entry, so the animation replays for each guest */
  key: number;
  name: string;
  admitted: number;
  remaining?: number | null;
  seat?: string | null;
  at: Date;
}

/** How long the welcome stays before the scanner comes back by itself */
export const SCAN_WELCOME_MS = 8000;

// Confetti burst around the check mark: fixed positions so every render is the same
const CONFETTI_COLORS = ["var(--color-primary)", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#06b6d4"];
const CONFETTI = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2 + (i % 2 ? 0.12 : -0.12);
  const distance = 78 + (i % 3) * 26;
  return {
    x: `${Math.round(Math.cos(angle) * distance)}px`,
    y: `${Math.round(Math.sin(angle) * distance)}px`,
    r: `${(i % 2 ? 1 : -1) * (180 + i * 25)}deg`,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    round: i % 3 === 0,
  };
});

const timeText = (d: Date) => d.toLocaleTimeString("ar-EG-u-nu-latn", { hour: "numeric", minute: "2-digit" });

/** Shown once a guest's entry is confirmed: an animated welcome with the entry details */
export const ScanWelcome: React.FC<{ data: ScanWelcomeData; eventTitle?: string; onNext: () => void }> = ({ data, eventTitle, onNext }) => {
  useEffect(() => {
    const t = setTimeout(onNext, SCAN_WELCOME_MS);
    return () => clearTimeout(t);
  }, [data.key, onNext]);

  const details = [
    { label: "تم دخول", value: `${data.admitted} ${data.admitted === 1 ? "شخص" : data.admitted === 2 ? "شخصين" : "أشخاص"}` },
    ...(data.remaining !== null && data.remaining !== undefined ? [{ label: "المتبقي في الدعوة", value: String(data.remaining) }] : []),
    ...(data.seat ? [{ label: "رقم الكرسي", value: data.seat }] : []),
    { label: "وقت الدخول", value: timeText(data.at) },
  ];

  return (
    <section
      key={data.key}
      role="status"
      aria-live="polite"
      className="scan-welcome-in relative overflow-hidden rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-gradient-to-b from-emerald-50 to-white dark:from-emerald-950/40 dark:to-slate-800 px-6 pt-8 pb-5 text-center"
    >
      {/* Check mark that draws itself, a ring that pings once, confetti behind it */}
      <div className="relative mx-auto h-24 w-24">
        <div className="scan-confetti pointer-events-none absolute inset-0" aria-hidden="true">
          {CONFETTI.map((c, i) => (
            <span
              key={i}
              className={c.round ? "h-2 w-2 rounded-full" : "h-2.5 w-1.5 rounded-sm"}
              style={{ background: c.color, "--x": c.x, "--y": c.y, "--r": c.r } as React.CSSProperties}
            />
          ))}
        </div>
        <span className="scan-ping absolute inset-0 rounded-full bg-emerald-400/40" aria-hidden="true" />
        <svg viewBox="0 0 56 56" className="relative h-24 w-24" aria-hidden="true">
          <circle cx="28" cy="28" r="26" className="fill-emerald-500/10" />
          <circle cx="28" cy="28" r="26" fill="none" strokeWidth="3" strokeLinecap="round" className="scan-check-ring stroke-emerald-500" />
          <path
            d="M17 29 l7.5 7.5 L39.5 21.5"
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="scan-check-mark stroke-emerald-600 dark:stroke-emerald-400"
          />
        </svg>
      </div>

      <div className="scan-stagger mt-5">
        <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">أهلاً وسهلاً</p>
        <h3 className="mt-1 text-3xl font-black leading-tight text-slate-900 dark:text-white break-words">{data.name}</h3>
        <p className="mt-2 text-base text-slate-600 dark:text-slate-300">سعداء بحضوركم، ونتمنى لكم وقتاً سعيداً</p>
        {eventTitle && <p className="mx-auto mt-1 max-w-xl text-xs text-slate-500 dark:text-slate-400">{eventTitle}</p>}
        <dl className="mx-auto mt-5 flex max-w-xl flex-wrap justify-center gap-2">
          {details.map((d) => (
            <div
              key={d.label}
              className="rounded-xl border border-emerald-100 dark:border-emerald-900/60 bg-white/80 dark:bg-slate-900/50 px-4 py-2"
            >
              <dt className="text-[11px] text-slate-500 dark:text-slate-400">{d.label}</dt>
              <dd className="text-base font-bold text-slate-800 dark:text-white tabular-nums">{d.value}</dd>
            </div>
          ))}
        </dl>
        <Button className="mt-6 w-full" leftIcon={<ScanLine className="h-4 w-4" />} onClick={onNext}>
          مسح الضيف التالي
        </Button>
      </div>

      {/* Time left before the scanner returns */}
      <div className="absolute inset-x-0 bottom-0 h-1 bg-emerald-100 dark:bg-emerald-900/40" aria-hidden="true">
        <div
          key={data.key}
          className="scan-countdown h-full bg-emerald-500"
          style={{ "--scan-countdown": `${SCAN_WELCOME_MS}ms` } as React.CSSProperties}
        />
      </div>
    </section>
  );
};
