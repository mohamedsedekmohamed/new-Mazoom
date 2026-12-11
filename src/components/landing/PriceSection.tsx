"use client";

import React from "react";
import { Check } from "lucide-react";
import { ScrollCarousel } from "@/components/landing/ScrollCarousel";
import { BrandText, SectionHeading } from "@/components/landing/landingContent";
import type { LandingPlan, LandingPlanPrice } from "@/types";

/**
 * GET / only returns `currency_id` (currency names are behind /admin).
 * Fill in the ids used on the site, e.g. { 2: "د.ك", 3: "ر.س" }; unknown ids show no label.
 */
const CURRENCY_LABELS: Record<number, string> = { 2: "د.ك", 3: "ر.س" };

const PriceLine: React.FC<{ p: LandingPlanPrice; main?: boolean; dark?: boolean }> = ({ p, main, dark }) => {
  const final = p.final_price ?? p.price;
  const hasDiscount = p.discount > 0 && p.price > final;
  const label = CURRENCY_LABELS[p.currency_id];
  const strong = dark ? "text-white" : "text-[#0f1f1e]";
  const soft = dark ? "text-white/55" : "text-[#0f1f1e]/50";
  const struck = dark ? "text-white/35" : "text-[#0f1f1e]/35";
  return (
    <div className={`flex items-baseline gap-2 ${main ? "" : soft}`}>
      {hasDiscount && <span className={`line-through ${struck} ${main ? "text-lg" : "text-sm"}`}>{p.price}</span>}
      <span className={main ? `text-5xl font-black ${strong}` : "text-lg font-bold"} dir="ltr">{final}</span>
      {label && <span className={main ? `text-base font-bold ${soft}` : "text-sm"}>{label}</span>}
      {main && hasDiscount && (
        <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">خصم {p.discount}</span>
      )}
    </div>
  );
};

interface PriceSectionProps {
  plans: LandingPlan[];
}

export const PriceSection: React.FC<PriceSectionProps> = ({ plans }) => {
  const handleWhatsApp = (planName: string) => {
    const phone = "96597378181";
    const message = `مرحباً 👋\nأرغب في طلب الباقة التالية:\n\n📦 الباقة: ${planName}\n\nيرجى التواصل معي لإكمال الطلب.`;
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <section className="py-20 md:py-28" id="pricing">
      <div className="w-full px-4 sm:px-6 lg:px-10">
        <SectionHeading eyebrow="الباقات والأسعار" title={<>باقات واضحة <BrandText>بدون مفاجآت</BrandText></>} subtitle="اختر الباقة الأنسب لحجم مناسبتك، ونحن نتكفل بالباقي." />

        {plans.length === 0 ? (
          <p data-aos="fade-up" className="text-center text-[#0f1f1e]/50">سيتم عرض الباقات قريباً</p>
        ) : (
          <ScrollCarousel ariaLabel="الباقات" itemClassName="w-[86%] sm:w-[60%] md:w-[calc(50%-10px)] lg:w-[calc(33.333%-14px)] xl:w-[calc(25%-15px)]">
            {plans.map((plan, index) => {
              const featured = index === 0;
              return (
                <div
                  key={plan.id}
                  data-aos="fade-up"
                  data-aos-delay={Math.min(index, 3) * 90}
                  className={`relative flex h-full flex-col rounded-[1.75rem] p-7 md:p-8 transition-all duration-300 ${
                    featured
                      ? "bg-[#0f1f1e] text-white shadow-[0_30px_60px_-30px_rgba(15,31,30,0.7)]"
                      : "bg-white border border-black/[0.07] hover:border-black/15"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-xl font-black">{plan.ar_title}</h3>
                    {featured && <span className="rounded-full bg-emerald-300/15 text-emerald-300 text-xs font-bold px-3 py-1">الأكثر طلباً</span>}
                  </div>
                  {plan.users_count > 0 && (
                    <p className={`mt-1.5 text-sm ${featured ? "text-white/55" : "text-[#0f1f1e]/50"}`}>حتى {plan.users_count} مدعو</p>
                  )}

                  <div className="mt-7 mb-7 space-y-1">
                    {plan.price.length > 0 ? (
                      plan.price.map((p, i) => <PriceLine key={`${p.currency_id}-${i}`} p={p} main={i === 0} dark={featured} />)
                    ) : (
                      <p className={`text-2xl font-black ${featured ? "text-white" : "text-[#0f1f1e]"}`}>حسب الطلب</p>
                    )}
                  </div>



                  {(plan.description ?? []).length > 0 && (
                    <ul className={`mb-7 space-y-3 border-t pt-6 ${featured ? "border-white/10" : "border-black/[0.06]"}`}>
                      {(plan.description ?? []).map((line, i) => (
                        <li key={i} className="flex items-start gap-3 text-[15px]">
                          <Check className={`mt-0.5 w-4 h-4 shrink-0 ${featured ? "text-emerald-300" : "text-[#52716b]"}`} />
                          <span className={featured ? "text-white/75" : "text-[#0f1f1e]/70"}>{line}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <button
                    type="button"
                    onClick={() => handleWhatsApp(plan.ar_title)}
                    className={`mt-auto w-full rounded-2xl py-3.5 font-bold transition-colors cursor-pointer ${
                      featured ? "bg-white text-[#0f1f1e] hover:bg-emerald-200" : "bg-[#0f1f1e] text-white hover:bg-[#52716b]"
                    }`}
                  >
                    {plan.price.length > 0 ? "اطلب الباقة" : "تواصل لمعرفة السعر"}
                  </button>
                </div>
              );
            })}
          </ScrollCarousel>
        )}
      </div>
    </section>
  );
};
