"use client";

import { DesignsSection } from "@/components/landing/DesignsSection";
import { CtaSection } from "@/components/landing/HomeSections";
import { useLandingData } from "@/components/landing/LandingDataContext";
import { BrandText, PageIntro } from "@/components/landing/landingContent";

export default function DesignsPage() {
  const { designs } = useLandingData();

  return (
    <div dir="rtl">
      <PageIntro eyebrow="التصاميم" title={<>اختر تصميمك <BrandText>أو اطلب تصميماً خاصاً</BrandText></>} subtitle="قوالب أنيقة لكل مناسبة، اضغط على أي تصميم لعرضه بالحجم الكامل." />
      <DesignsSection designs={designs} variant="grid" />
      <CtaSection />
    </div>
  );
}
