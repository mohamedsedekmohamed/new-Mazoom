"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Maximize2, X } from "lucide-react";
import { Marquee } from "@/components/landing/Marquee";
import { BrandText, SectionHeading } from "@/components/landing/landingContent";
import type { LandingDesign } from "@/types";

interface DesignsSectionProps {
  designs: LandingDesign[];
  /** second row on the home page (API `desgns_2`); falls back to the first list */
  designs2?: LandingDesign[];
  /** "marquee" on the home page, "grid" for the full gallery page */
  variant?: "marquee" | "grid";
}

export const DesignsSection: React.FC<DesignsSectionProps> = ({ designs, designs2 = [], variant = "marquee" }) => {
  const [selected, setSelected] = useState<LandingDesign | null>(null);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  const card = (item: LandingDesign, key: string, size: "sm" | "grid" = "sm") => (
    <button
      key={key}
      type="button"
      onClick={() => setSelected(item)}
      className={`group relative shrink-0 overflow-hidden rounded-2xl border border-black/[0.06] bg-white text-start cursor-pointer transition-shadow duration-300 hover:shadow-[0_24px_50px_-24px_rgba(15,31,30,0.45)] ${
        size === "sm" ? "w-[170px] sm:w-[210px]" : "w-full"
      }`}
    >
      <div className="aspect-[3/4] overflow-hidden bg-[#f1f4f3]">
        <img
          src={item.file}
          alt={item.ar_name || item.en_name}
          loading="lazy"
          draggable={false}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
        />
      </div>
      <div className="flex items-center justify-between gap-2 px-3.5 py-3">
        <span className="truncate text-sm font-bold text-[#0f1f1e]">{item.ar_name || item.en_name}</span>
        <Maximize2 className="w-4 h-4 shrink-0 text-[#0f1f1e]/30 group-hover:text-[#52716b] transition-colors" />
      </div>
    </button>
  );

  const rowB = designs2.length > 0 ? designs2 : [...designs].reverse();

  return (
    <section className={variant === "grid" ? "py-16 md:py-20" : "py-20 md:py-28 overflow-hidden"} dir="rtl" id="designs">
      <div className="w-full px-4 sm:px-6 lg:px-10">
        <SectionHeading eyebrow="معرض الأعمال" title={<>تصاميم <BrandText>تليق بمناسبتك</BrandText></>} subtitle="اضغط على أي تصميم لعرضه بالحجم الكامل." />
      </div>

      {designs.length === 0 ? (
        <p data-aos="fade-up" className="text-center text-[#0f1f1e]/50">لا توجد تصاميم حالياً</p>
      ) : variant === "grid" ? (
        <div className="w-full px-4 sm:px-6 lg:px-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4 md:gap-5">
          {designs.map((d, i) => (
            <div key={d.id} data-aos="fade-up" data-aos-delay={(i % 4) * 70}>
              {card(d, `g-${d.id}`, "grid")}
            </div>
          ))}
        </div>
      ) : (
        <div data-aos="fade-up" className="space-y-5">
          <Marquee duration={Math.max(30, designs.length * 6)}>{designs.map((d) => card(d, `a-${d.id}`))}</Marquee>
          <Marquee duration={Math.max(34, rowB.length * 6)} reverse>
            {rowB.map((d) => card(d, `b-${d.id}`))}
          </Marquee>
          <div className="pt-6 text-center">
            <Link
              href="/designs"
              className="inline-flex items-center gap-2 rounded-2xl border border-black/[0.08] bg-white px-6 py-3.5 font-bold text-[#0f1f1e] hover:border-black/20 transition-colors"
            >
              كل التصاميم <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0f1f1e]/80 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.94, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 16 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="relative flex max-h-[90vh] w-full max-w-3xl flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="إغلاق"
                className="absolute -top-12 left-0 w-10 h-10 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <img src={selected.file} alt={selected.ar_name || selected.en_name} className="max-h-[80vh] max-w-full rounded-2xl object-contain shadow-2xl" />
              <p className="mt-4 text-lg font-bold text-white">{selected.ar_name}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
