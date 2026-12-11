"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";

// Deterministic decorative positions prevent SSR/CSR hydration mismatches
const DECOR_CIRCLES = [
  { size: 220, top: "10%", left: "15%", duration: 12 },
  { size: 280, top: "30%", left: "60%", duration: 14 },
  { size: 320, top: "55%", left: "25%", duration: 16 },
  { size: 360, top: "70%", left: "75%", duration: 18 },
] as const;

export const HeroSection: React.FC = () => {
  return (
    <section
      id="hero"
      className="relative py-12 flex flex-col lg:flex-row items-center justify-between z-10 overflow-hidden"
    >
      <Image
        src="/assets/2.webp"
        alt="Mazoom Header Backdrop"
        width={1440}
        height={600}
        className="absolute w-full h-auto top-0 z-0 pointer-events-none"
        priority
      />

      <div className="absolute inset-0 overflow-hidden -z-10 pointer-events-none">
        {DECOR_CIRCLES.map((circle, i) => (
          <motion.div
            key={i}
            animate={{ y: [0, -35, 0], x: [0, 25, 0], scale: [1, 1.08, 1] }}
            transition={{ duration: circle.duration, repeat: Infinity, ease: "easeInOut" }}
            className="absolute rounded-full bg-emerald-300/20 blur-[80px]"
            style={{
              width: `${circle.size}px`,
              height: `${circle.size}px`,
              top: circle.top,
              left: circle.left,
            }}
          />
        ))}
      </div>

      <div className="lg:w-1/2 flex flex-col items-start space-y-8 px-6 lg:px-12 z-10 pt-36 lg:pt-56">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="space-y-6"
        >
          <span className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 px-5 py-2.5 rounded-full text-sm font-bold border border-emerald-100 shadow-sm">
            <span>✨</span> الحل الذكي لتنظيم المناسبات
          </span>

          <h1 className="text-5xl lg:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-l from-[#5a6d6d] to-emerald-600 leading-[1.2] pb-2">
            Mazoom Invitations
          </h1>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.8 }}
          className="text-gray-500 text-lg lg:text-xl max-w-lg leading-relaxed"
        >
          نقدم لك تجربة استثنائية لإدارة ضيوفك باستخدام تقنية الـ QR Code. بساطة في
          الأداء، دقة في التنظيم، وفخامة تليق بمناسبتك.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.8 }}
          className="flex flex-wrap gap-5 w-full justify-start"
        >
          <Link
            href="/contact"
            className="bg-[#5a6d6d] text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-gray-900 transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-1"
          >
            ابدأ تجربتك الآن
          </Link>

          <Link
            href="/services"
            className="flex items-center gap-4 group bg-white px-6 py-4 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300"
          >
            <div className="w-10 h-10 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-300">
              <svg fill="currentColor" viewBox="0 0 24 24" className="w-5 h-5 rotate-180">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
            <span className="text-gray-700 font-bold group-hover:text-emerald-600 transition-colors">
              شاهد كيف يعمل
            </span>
          </Link>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1, ease: "easeOut" }}
        className="lg:w-1/2 relative flex justify-center items-center mt-16 lg:mt-0"
      >
        <div className="absolute w-[350px] h-[350px] md:w-[450px] md:h-[450px] border border-emerald-200 rounded-full animate-[spin_15s_linear_infinite] opacity-40" />
        <div className="absolute w-[300px] h-[300px] bg-gradient-to-tr from-emerald-100 to-blue-50 rounded-full blur-3xl opacity-60" />

        <motion.div
          animate={{ y: [0, -15, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className="relative z-20 pt-24 md:pt-40 lg:pt-56"
        >
          <Image
            src="/assets/3.webp"
            alt="تطبيق معزوم"
            width={380}
            height={680}
            className="max-w-[280px] md:max-w-[380px] h-auto drop-shadow-[0_30px_40px_rgba(0,0,0,0.15)]"
            priority
          />

          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            className="absolute -right-8 bottom-0 bg-white/90 backdrop-blur-md p-4 rounded-2xl shadow-2xl hidden md:flex items-center gap-4 border border-white/50"
          >
            <div className="w-12 h-12 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center text-white shadow-inner">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500 font-medium">دعوات مؤكدة</p>
              <p className="font-black text-gray-800 text-lg">+10,000</p>
            </div>
          </motion.div>
        </motion.div>
      </motion.div>
    </section>
  );
};
