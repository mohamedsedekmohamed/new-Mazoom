"use client";

import { BentoFeatures, CtaSection, StepsSection } from "@/components/landing/HomeSections";
import { BrandText, LANDING_FEATURES, PageIntro } from "@/components/landing/landingContent";

export default function ServicesPage() {
  return (
    <div dir="rtl">
      <PageIntro
        eyebrow="خدمات التطبيق"
        title={<>مميزات ذكية <BrandText>لمناسبة بلا تعب</BrandText></>}
        subtitle="تجربة رقمية تدمج بين سهولة الاستخدام وقوة التكنولوجيا في مكان واحد."
      />

      <section className="py-14 md:py-20">
        <div className="w-full px-4 sm:px-6 lg:px-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 md:gap-5">
          {LANDING_FEATURES.map((f, i) => (
            <div
              key={f.id}
              data-aos="fade-up"
              data-aos-delay={(i % 3) * 80}
              className="group rounded-[1.75rem] border border-black/[0.06] bg-white p-7 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-24px_rgba(15,31,30,0.3)]"
            >
              <span className="flex w-12 h-12 items-center justify-center rounded-2xl bg-[#e9efed] text-[#52716b] transition-colors group-hover:bg-[#0f1f1e] group-hover:text-white [&_svg]:w-6 [&_svg]:h-6">
                {f.icon}
              </span>
              <h2 className="mt-6 text-xl font-black text-[#0f1f1e]">{f.title}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-[#0f1f1e]/55">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <BentoFeatures />
      <StepsSection />
      <CtaSection />
    </div>
  );
}
