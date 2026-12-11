"use client";

import React from "react";
import { motion } from "framer-motion";
import type { LandingPlan, LandingPlanPrice } from "@/types";

/**
 * GET / only returns `currency_id` (currency names are behind /admin).
 * Fill in the ids used on the site, e.g. { 2: "د.ك", 3: "ر.س" }; unknown ids show no label.
 */
const CURRENCY_LABELS: Record<number, string> = { 2: "د.ك", 3: "ر.س" };

const PriceLine: React.FC<{ p: LandingPlanPrice; main?: boolean }> = ({ p, main }) => {
  const final = p.final_price ?? p.price;
  const hasDiscount = p.discount > 0 && p.price > final;
  const label = CURRENCY_LABELS[p.currency_id];
  return (
    <div className={main ? "flex items-baseline justify-center gap-2" : "flex items-baseline justify-center gap-2 text-gray-500"}>
      {hasDiscount && <span className={main ? "text-lg line-through text-gray-400" : "text-sm line-through text-gray-400"}>{p.price}</span>}
      <span className={main ? "text-4xl font-black text-gray-900" : "text-lg font-bold"}>{final}</span>
      {label && <span className={main ? "text-base font-bold text-gray-500" : "text-sm"}>{label}</span>}
      {main && hasDiscount && (
        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">خصم {p.discount}</span>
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
    <section className="py-24" id="pricing">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-4">
            باقات تناسب <span className="text-[#5a6d6d]">احتياجاتك</span>
          </h2>
          <p className="text-gray-500 text-lg">اختر الباقة الأنسب لحجم مناسبتك</p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: index * 0.08 }}
              className={`rounded-[2rem] bg-white p-8 relative transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl flex flex-col ${
                index === 0
                  ? "border-2 border-[#5a6d6d] shadow-xl lg:scale-105 z-10 lg:-mt-4 lg:mb-4"
                  : "shadow-md border border-gray-100"
              }`}
            >
              {index === 0 && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-[#5a6d6d] to-emerald-600 text-white text-sm font-bold px-6 py-1.5 rounded-full shadow-md">
                  الأكثر طلباً
                </div>
              )}

              <div className="text-center mb-8 border-b border-gray-100 pb-8">
                <h3 className="text-2xl font-black text-gray-900 mb-2">
                  {plan.ar_title}
                </h3>

                {plan.users_count > 0 && (
                  <p className="text-[#5a6d6d] font-medium mb-6 bg-[#5a6d6d]/10 inline-block px-4 py-1 rounded-full text-sm">
                    حتى {plan.users_count} مدعو
                  </p>
                )}

                {plan.price.length > 0 ? (
                  <div className="space-y-1">
                    {plan.price.map((p, i) => (
                      <PriceLine key={`${p.currency_id}-${i}`} p={p} main={i === 0} />
                    ))}
                  </div>
                ) : (
                  <p className="text-lg font-bold text-gray-500">تواصل معنا لمعرفة السعر</p>
                )}
              </div>

              <ul className="space-y-4 grow mb-8">
                {(plan.description ?? []).map((line, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <span className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs bg-emerald-100 text-emerald-600">
                      ✓
                    </span>
                    <span className="font-medium text-gray-700">{line}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => handleWhatsApp(plan.ar_title)}
                className={`w-full py-4 rounded-xl font-bold transition-all duration-300 shadow-md hover:shadow-lg mt-auto cursor-pointer ${
                  index === 0
                    ? "bg-[#5a6d6d] text-white hover:bg-gray-900"
                    : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                }`}
              >
                اطلب الباقة
              </button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
