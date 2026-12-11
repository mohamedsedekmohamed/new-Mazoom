"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

interface TestimonialEntry {
  name: string;
  text: string;
}

const TESTIMONIALS: TestimonialEntry[] = [
  {
    name: "نوال المطيري",
    text: "أحببت كيف أمكنني تخصيص بطاقتي بسهولة. كانت الخيارات كثيرة والنتيجة كانت مثالية. أعجب ضيوفي بالدعوة كثيراً وسأستخدم التطبيق مرة أخرى في المستقبل.",
  },
  {
    name: "محمد العتيبي",
    text: "التجربة كانت رائعة وسهلة الاستخدام. إدارة الدعوات وتنظيم الضيوف أصبح أسهل بكثير بفضل تطبيق معزوم.",
  },
  {
    name: "سارة القحطاني",
    text: "خدمة ممتازة وتصميمات جميلة. وفرت علي الكثير من الوقت والجهد في تنظيم مناسبتي، أنصح به بشدة.",
  },
  {
    name: "علي الشمري",
    text: "تجربة رائعة من البداية للنهاية، تصميمات أنيقة وسهلة التخصيص. أحببت سهولة مشاركة الدعوات مع الضيوف.",
  },
  {
    name: "ريم الفهد",
    text: "خدمة عملاء ممتازة ودعم سريع عند الحاجة. التطبيق جعل تنظيم الحفل ممتعاً وسلساً للغاية.",
  },
  {
    name: "فهد السالم",
    text: "أفضل طريقة لإرسال دعوات بشكل احترافي وسهل. أنصح جميع أصدقائي باستخدامه لكل مناسباتهم.",
  },
];

export const TestimonialsSection: React.FC = () => {
  const [current, setCurrent] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (isHovered) return;
    const interval = window.setInterval(() => {
      setCurrent((prev) => (prev + 1) % TESTIMONIALS.length);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [isHovered]);

  const activeItem = TESTIMONIALS[current] ?? TESTIMONIALS[0]!;
  const initialChar = activeItem.name.charAt(0);

  return (
    <section dir="rtl" className="relative py-28 bg-[#fcfcfc] overflow-hidden">
      <div className="absolute top-20 right-10 w-64 h-64 bg-emerald-100/40 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-20 left-10 w-80 h-80 bg-[#5a6d6d]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="container mx-auto px-6 text-center z-10 relative">
        <div className="mb-16">
          <span className="inline-block bg-emerald-50 text-emerald-700 px-5 py-2 rounded-full text-sm font-bold border border-emerald-100 mb-4 shadow-sm">
            💬 ثقة عملائنا
          </span>
          <h2 className="text-4xl lg:text-5xl font-black text-gray-900 leading-tight">
            ما يقوله{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-l from-[#5a6d6d] to-emerald-600">
              عملاؤنا
            </span>
          </h2>
        </div>

        <div
          className="relative max-w-4xl mx-auto h-[360px] md:h-[300px]"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={current}
              initial={{ opacity: 0, x: 80 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -80 }}
              transition={{ duration: 0.5 }}
              className="absolute inset-0 flex items-center justify-center w-full"
            >
              <div className="bg-white/90 backdrop-blur-xl p-10 md:p-14 rounded-[2.5rem] shadow-[0_30px_60px_rgba(0,0,0,0.08)] border border-white flex flex-col items-center justify-center relative w-full h-full overflow-hidden">
                <span className="absolute -top-6 -right-2 text-[180px] text-emerald-100/50 font-serif leading-none select-none z-0 pointer-events-none">
                  ”
                </span>

                <div className="relative z-10 flex flex-col items-center">
                  <p className="text-gray-700 leading-relaxed text-lg md:text-2xl md:max-w-2xl font-medium text-center mb-8">
                    &ldquo;{activeItem.text}&rdquo;
                  </p>

                  <div className="flex flex-col items-center gap-3">
                    <div className="flex gap-1 text-yellow-400 text-lg">
                      <span>★</span>
                      <span>★</span>
                      <span>★</span>
                      <span>★</span>
                      <span>★</span>
                    </div>

                    <div className="flex items-center gap-4 mt-2 bg-gray-50 px-6 py-2 rounded-full border border-gray-100">
                      <h4 className="font-bold text-gray-900 text-lg">{activeItem.name}</h4>
                      <div className="w-10 h-10 bg-gradient-to-br from-[#5a6d6d] to-emerald-500 rounded-full flex items-center justify-center text-white font-bold shadow-md ring-2 ring-white">
                        {initialChar}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex justify-center items-center gap-3 mt-12">
          {TESTIMONIALS.map((entry, index) => (
            <motion.button
              key={entry.name}
              type="button"
              onClick={() => setCurrent(index)}
              animate={{
                width: index === current ? 40 : 12,
                backgroundColor: index === current ? "#059669" : "#e5e7eb",
              }}
              className="h-3 rounded-full shadow-sm cursor-pointer"
              aria-label={`Slide ${index + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
