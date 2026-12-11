"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Bell, Check, Gift } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { BrandText, LANDING_STEPS, SectionHeading } from "@/components/landing/landingContent";

/* ─────────────── Bento features ─────────────── */

const tileBase =
  "group relative overflow-hidden rounded-[1.75rem] border p-6 md:p-7 transition-all duration-300 hover:shadow-[0_24px_50px_-24px_rgba(15,31,30,0.3)] hover:-translate-y-0.5";
const tile = `${tileBase} border-black/[0.06] bg-white`;
const tileDark = `${tileBase} border-transparent bg-[#0f1f1e]`;

const TileText: React.FC<{ title: string; desc: string }> = ({ title, desc }) => (
  <div className="relative z-10">
    <h3 className="text-xl font-black text-[#0f1f1e]">{title}</h3>
    <p className="mt-2 text-[15px] leading-relaxed text-[#0f1f1e]/55">{desc}</p>
  </div>
);

/** Decorative 21×21 QR look-alike: three finder squares + a fixed pseudo-random fill */
const QR_N = 21;
const inFinder = (x: number, y: number) => {
  const f = (fx: number, fy: number) => {
    const dx = x - fx, dy = y - fy;
    if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return null;
    const edge = dx === 0 || dy === 0 || dx === 6 || dy === 6;
    const core = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4;
    return edge || core;
  };
  return f(0, 0) ?? f(QR_N - 7, 0) ?? f(0, QR_N - 7);
};
const QR_CELLS = Array.from({ length: QR_N * QR_N }, (_, i) => {
  const x = i % QR_N, y = Math.floor(i / QR_N);
  const finder = inFinder(x, y);
  if (finder !== null) return finder;
  if ((x === 7 && y < 8) || (y === 7 && x < 8) || (x === QR_N - 8 && y < 8) || (y === 7 && x > QR_N - 9) || (x === 7 && y > QR_N - 9) || (y === QR_N - 8 && x < 8)) return false;
  return ((x * 73 + y * 151 + x * y * 7) % 11) < 5;
});
const QrMock: React.FC = () => (
  <svg viewBox={`0 0 ${QR_N} ${QR_N}`} className="w-full h-full" shapeRendering="crispEdges" aria-hidden>
    {QR_CELLS.map((on, i) => (on ? <rect key={i} x={i % QR_N} y={Math.floor(i / QR_N)} width="1" height="1" fill="currentColor" /> : null))}
  </svg>
);

const BARS = [38, 62, 48, 80, 66, 92, 74];

export const BentoFeatures: React.FC = () => (
  <section id="features" className="py-20 md:py-28">
    <div className="w-full px-4 sm:px-6 lg:px-10">
      <SectionHeading eyebrow="كل ما تحتاجه" title={<>كل مناسبتك <BrandText>في منصة واحدة</BrandText></>} subtitle="بدون أوراق ولا قوائم يدوية. كل شيء يتم تلقائياً وأنت تتابع من جوالك." />

      <div className="grid grid-cols-1 md:grid-cols-6 gap-4 md:gap-5">
        {/* WhatsApp invitations */}
        <div data-aos="fade-up" className={`${tile} md:col-span-4 min-h-[300px]`}>
          <TileText title="الدعوات عبر واتساب" desc="نرسل بطاقة الدعوة لكل ضيف باسمه، مع أزرار التأكيد أو الاعتذار والموقع على الخريطة." />
          <div className="mt-6 space-y-2.5 max-w-md">
            <div className="w-fit max-w-[85%] rounded-2xl rounded-ss-md bg-[#f1f4f3] px-4 py-2.5 text-sm text-[#0f1f1e]/80">
              يسعدنا دعوتكم لحضور حفل زفاف أحمد و سارة 💍
            </div>
            <div className="flex gap-2">
              <span className="rounded-xl border border-black/[0.08] px-3 py-1.5 text-xs font-bold text-[#0f1f1e]/70">تأكيد الحضور</span>
              <span className="rounded-xl border border-black/[0.08] px-3 py-1.5 text-xs font-bold text-[#0f1f1e]/70">اعتذار</span>
              <span className="rounded-xl border border-black/[0.08] px-3 py-1.5 text-xs font-bold text-[#0f1f1e]/70">الموقع</span>
            </div>
            <div className="w-fit me-auto ms-12 rounded-2xl rounded-se-md bg-[#d9fdd3] px-4 py-2.5 text-sm text-[#0f1f1e]/80 flex items-center gap-2">
              تأكيد الحضور — 3 أشخاص <Check className="w-4 h-4 text-sky-500" />
            </div>
          </div>
          <FaWhatsapp className="absolute -bottom-6 -left-6 w-36 h-36 text-[#0f1f1e]/[0.03]" />
        </div>

        {/* QR entry */}
        <div data-aos="fade-up" data-aos-delay="80" className={`${tileDark} md:col-span-2`}>
          <div className="relative z-10">
            <h3 className="text-xl font-black text-white">دخول بالـ QR</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-white/55">كود خاص لكل ضيف، يُمسح عند البوابة خلال ثانية.</p>
          </div>
          <div className="mt-6 mx-auto w-32 h-32 rounded-2xl bg-white p-3 text-[#0f1f1e] transition-transform duration-500 group-hover:scale-105 group-hover:rotate-2">
            <QrMock />
          </div>
        </div>

        {/* live reports */}
        <div data-aos="fade-up" className={`${tile} md:col-span-2`}>
          <TileText title="تقارير لحظية" desc="المؤكدون، المعتذرون، ومن لم يرد بعد — بأرقام واضحة." />
          <div className="mt-6 flex items-end gap-2 h-24">
            {BARS.map((h, i) => (
              <span
                key={i}
                className="flex-1 rounded-t-lg bg-[#52716b]/15 group-hover:bg-[#52716b]/80 transition-all duration-500"
                style={{ height: `${h}%`, transitionDelay: `${i * 40}ms` }}
              />
            ))}
          </div>
        </div>

        {/* designs */}
        <div data-aos="fade-up" data-aos-delay="80" className={`${tile} md:col-span-2`}>
          <TileText title="تصاميم متنوعة" desc="قوالب جاهزة لكل مناسبة، أو نصمم دعوتك الخاصة." />
          <div className="relative mt-6 h-24">
            {["bg-[#e7ddd0] rotate-[-8deg]", "bg-[#dfe8e5] rotate-[2deg]", "bg-[#f3e4e4] rotate-[10deg]"].map((c, i) => (
              <span
                key={c}
                className={`absolute top-0 left-1/2 w-16 h-24 -ml-8 rounded-lg border border-black/[0.06] shadow-sm transition-transform duration-500 ${c}`}
                style={{ translate: `${(i - 1) * 34}px 0` }}
              />
            ))}
          </div>
        </div>

        {/* reminders & greetings */}
        <div data-aos="fade-up" data-aos-delay="160" className={`${tile} md:col-span-2`}>
          <TileText title="تذكير وتهنئة" desc="رسائل تذكير قبل المناسبة، واستقبال تهاني الضيوف نصاً وصوتاً." />
          <div className="mt-6 space-y-2">
            <div className="flex items-center gap-3 rounded-xl border border-black/[0.06] px-3 py-2.5 transition-transform group-hover:-translate-x-1">
              <Bell className="w-4 h-4 text-amber-500" />
              <span className="text-sm text-[#0f1f1e]/70">تذكير: المناسبة غداً 8 مساءً</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-black/[0.06] px-3 py-2.5 transition-transform delay-75 group-hover:-translate-x-1">
              <Gift className="w-4 h-4 text-rose-500" />
              <span className="text-sm text-[#0f1f1e]/70">تهنئة جديدة من نوال 💐</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
);

/* ─────────────── Steps ─────────────── */

export const StepsSection: React.FC = () => (
  <section id="how" className="py-20 md:py-28 bg-white border-y border-black/[0.05]">
    <div className="w-full px-4 sm:px-6 lg:px-10">
      <SectionHeading eyebrow="كيف يعمل" title={<>أربع خطوات <BrandText>فقط</BrandText></>} />

      <ol className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
        <span className="hidden lg:block absolute top-6 right-[12%] left-[12%] h-px bg-gradient-to-l from-transparent via-black/10 to-transparent" aria-hidden />
        {LANDING_STEPS.map((s, i) => (
          <li key={s.id} data-aos="fade-up" data-aos-delay={i * 100} className="relative text-center">
            <span className="relative z-10 mx-auto flex w-12 h-12 items-center justify-center rounded-2xl bg-[#0f1f1e] text-white shadow-[0_10px_24px_-10px_rgba(15,31,30,0.6)]">
              {s.icon}
            </span>
            <p className="mt-5 text-xs font-bold text-[#52716b]">الخطوة {s.id}</p>
            <h3 className="mt-1.5 text-lg font-black text-[#0f1f1e]">{s.title}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-[#0f1f1e]/55 max-w-[16rem] mx-auto">{s.desc}</p>
          </li>
        ))}
      </ol>
    </div>
  </section>
);

/* ─────────────── CTA ─────────────── */

export const CtaSection: React.FC = () => (
  <section className="py-20 md:py-28">
    <div className="w-full px-4 sm:px-6 lg:px-10">
      <div
        data-aos="fade-up"
        className="relative overflow-hidden rounded-[2rem] md:rounded-[2.5rem] bg-[#0f1f1e] px-6 py-16 md:py-20 text-center"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_80%_at_50%_0%,rgba(110,231,183,0.18),transparent_70%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(60%_60%_at_50%_50%,#000,transparent)]" />
        <div className="relative">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-white leading-tight">جاهز لمناسبتك القادمة؟</h2>
          <p className="mx-auto mt-4 max-w-xl text-white/60 text-lg">تواصل معنا الآن ونجهّز لك الدعوات والإرسال خلال وقت قياسي.</p>
          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href="https://wa.me/96597378181"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-7 py-4 font-bold text-[#0f1f1e] hover:bg-emerald-200 transition-colors"
            >
              <FaWhatsapp className="w-5 h-5 text-emerald-600" /> تواصل عبر واتساب
            </a>
            <Link
              href="/pricing"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 px-7 py-4 font-bold text-white hover:bg-white/10 transition-colors"
            >
              عرض الباقات <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  </section>
);
