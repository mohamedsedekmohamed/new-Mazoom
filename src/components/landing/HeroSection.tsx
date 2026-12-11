"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Check, MessageCircle, QrCode } from "lucide-react";
import { Marquee } from "@/components/landing/Marquee";
import { LANDING_OCCASIONS } from "@/components/landing/landingContent";

const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

export const HeroSection: React.FC = () => {
  return (
    <section id="hero" className="relative overflow-hidden pt-14 md:pt-20">
      {/* soft brand glow behind the headline */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[640px] bg-[radial-gradient(60%_50%_at_50%_0%,rgba(82,113,107,0.16),transparent_70%)]" />

      <div className="relative mx-auto max-w-5xl px-6 text-center">
        <Link
          href="/services"
          style={delay(0)}
          className="hero-in group inline-flex items-center gap-2 rounded-full border border-black/[0.07] bg-white/70 backdrop-blur ps-1.5 pe-4 py-1.5 text-sm text-[#0f1f1e]/70 hover:text-[#0f1f1e] transition-colors"
        >
          <span className="rounded-full bg-[#0f1f1e] text-white text-xs font-bold px-2.5 py-1">جديد</span>
          إرسال الدعوات وتأكيد الحضور عبر واتساب
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
        </Link>

        <h1 style={delay(80)} className="hero-in mt-7 text-[2.6rem] leading-[1.15] sm:text-6xl md:text-7xl font-black text-[#0f1f1e]">
          دعوات رقمية أنيقة
          <br />
          ودخول <span className="text-[#52716b]">بلمسة واحدة</span>
        </h1>

        <p style={delay(160)} className="hero-in mx-auto mt-6 max-w-2xl text-lg md:text-xl leading-relaxed text-[#0f1f1e]/55">
          صمّم دعوتك، أرسلها لضيوفك عبر واتساب، تابع التأكيدات لحظة بلحظة، واستقبلهم يوم المناسبة بكود QR خاص لكل ضيف.
        </p>

        <div style={delay(240)} className="hero-in mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/contact"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0f1f1e] px-7 py-4 font-bold text-white shadow-[0_10px_30px_-10px_rgba(15,31,30,0.6)] hover:bg-[#52716b] transition-colors"
          >
            ابدأ مناسبتك الآن <ArrowLeft className="w-4 h-4" />
          </Link>
          <Link
            href="/designs"
            className="w-full sm:w-auto inline-flex items-center justify-center rounded-2xl border border-black/[0.08] bg-white px-7 py-4 font-bold text-[#0f1f1e] hover:border-black/20 transition-colors"
          >
            تصفح التصاميم
          </Link>
        </div>
      </div>

      {/* product stage */}
      <div style={delay(320)} className="hero-in relative mx-auto mt-14 md:mt-20 w-full px-4 sm:px-6 lg:px-10">
        <div className="relative overflow-hidden rounded-[2rem] md:rounded-[2.5rem] border border-black/[0.06] bg-gradient-to-b from-[#e9efed] to-[#f6f8f7] pt-10 md:pt-14 h-[380px] sm:h-[440px] md:h-[520px]">
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(15,31,30,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,31,30,0.05)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(70%_60%_at_50%_40%,#000,transparent)]" />

          <Image
            src="/assets/3.webp"
            alt="تطبيق معزوم"
            width={380}
            height={680}
            priority
            className="relative z-10 mx-auto w-[220px] sm:w-[260px] md:w-[300px] h-auto drop-shadow-[0_30px_40px_rgba(15,31,30,0.25)]"
          />

          {/* floating UI cards */}
          <div className="absolute z-20 top-10 md:top-16 right-3 sm:right-8 md:right-16 w-[180px] sm:w-[230px] rounded-2xl border border-black/[0.06] bg-white/90 backdrop-blur p-3 sm:p-4 shadow-[0_20px_40px_-18px_rgba(15,31,30,0.35)] text-start">
            <div className="flex items-center gap-2 text-xs text-[#0f1f1e]/50">
              <MessageCircle className="w-4 h-4 text-emerald-500" /> واتساب • الآن
            </div>
            <p className="mt-2 text-sm font-bold text-[#0f1f1e]">تم تأكيد حضورك 🎉</p>
            <p className="mt-1 text-xs text-[#0f1f1e]/55 leading-relaxed">عدد الضيوف: 3 — سيصلك كود الدخول قبل المناسبة.</p>
          </div>

          <div className="absolute z-20 bottom-8 md:bottom-14 left-3 sm:left-8 md:left-16 w-[170px] sm:w-[220px] rounded-2xl border border-black/[0.06] bg-white/90 backdrop-blur p-3 sm:p-4 shadow-[0_20px_40px_-18px_rgba(15,31,30,0.35)] text-start">
            <p className="text-xs text-[#0f1f1e]/50">نسبة التأكيد</p>
            <p className="mt-1 text-2xl font-black text-[#0f1f1e]" dir="ltr">82%</p>
            <div className="mt-3 h-1.5 rounded-full bg-black/[0.06] overflow-hidden">
              <div className="h-full w-[82%] rounded-full bg-[#52716b]" />
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-[#0f1f1e]/55">
              <Check className="w-3.5 h-3.5 text-emerald-500" /> 246 من 300 ضيف
            </div>
          </div>

          <div className="hidden sm:flex absolute z-20 bottom-24 right-8 md:right-20 items-center gap-3 rounded-2xl border border-black/[0.06] bg-[#0f1f1e] text-white px-4 py-3 shadow-xl">
            <span className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
              <QrCode className="w-5 h-5 text-emerald-300" />
            </span>
            <span className="text-start">
              <span className="block text-[11px] text-white/50">بوابة الدخول</span>
              <span className="block text-sm font-bold">تم المسح • مرحباً بك</span>
            </span>
          </div>
        </div>
      </div>

      {/* occasions strip */}
      <div className="w-full px-4 sm:px-6 lg:px-10 mt-14 md:mt-16">
        <p className="text-center text-sm text-[#0f1f1e]/45 mb-5">نخدم جميع أنواع المناسبات</p>
        <Marquee duration={35}>
          {LANDING_OCCASIONS.map((o) => (
            <span key={o} className="shrink-0 rounded-full border border-black/[0.07] bg-white px-5 py-2.5 text-[15px] font-semibold text-[#0f1f1e]/70">
              {o}
            </span>
          ))}
        </Marquee>
      </div>
    </section>
  );
};
