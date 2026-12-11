"use client";

import React from "react";
import { Star } from "lucide-react";
import { Marquee } from "@/components/landing/Marquee";
import { BrandText, LANDING_TESTIMONIALS, SectionHeading } from "@/components/landing/landingContent";

type Review = (typeof LANDING_TESTIMONIALS)[number];

const ReviewCard: React.FC<{ r: Review }> = ({ r }) => (
  <figure className="w-[300px] sm:w-[360px] shrink-0 rounded-[1.5rem] border border-black/[0.06] bg-white p-6 text-start">
    <div className="flex gap-0.5 text-amber-400">
      {Array.from({ length: 5 }, (_, k) => (
        <Star key={k} className="w-4 h-4 fill-current" />
      ))}
    </div>
    <blockquote className="mt-4 text-[15px] leading-relaxed text-[#0f1f1e]/75">{r.text}</blockquote>
    <figcaption className="mt-5 flex items-center gap-3">
      <span className="flex w-10 h-10 items-center justify-center rounded-full bg-[#e9efed] font-bold text-[#52716b]">{r.name.charAt(0)}</span>
      <span className="text-sm">
        <span className="block font-bold text-[#0f1f1e]">{r.name}</span>
        <span className="block text-[#0f1f1e]/45">عميل معزوم</span>
      </span>
    </figcaption>
  </figure>
);

export const TestimonialsSection: React.FC = () => {
  const half = Math.ceil(LANDING_TESTIMONIALS.length / 2);
  const rowA = LANDING_TESTIMONIALS.slice(0, half);
  const rowB = LANDING_TESTIMONIALS.slice(half);
  return (
    <section dir="rtl" className="py-20 md:py-28 bg-white border-y border-black/[0.05] overflow-hidden">
      <div className="w-full px-4 sm:px-6 lg:px-10">
        <SectionHeading eyebrow="آراء العملاء" title={<>عملاؤنا <BrandText>يتحدثون عنا</BrandText></>} />
      </div>
      <div data-aos="fade-up" className="space-y-5">
        <Marquee duration={45}>{[...rowA, ...rowA].map((r, i) => <ReviewCard key={`a${i}`} r={r} />)}</Marquee>
        <Marquee duration={50} reverse>
          {[...rowB, ...rowB].map((r, i) => (
            <ReviewCard key={`b${i}`} r={r} />
          ))}
        </Marquee>
      </div>
    </section>
  );
};
