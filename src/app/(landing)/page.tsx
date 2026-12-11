"use client";

import { DesignsSection } from "@/components/landing/DesignsSection";
import { HeroSection } from "@/components/landing/HeroSection";
import { BentoFeatures, CtaSection, StepsSection } from "@/components/landing/HomeSections";
import { useLandingData } from "@/components/landing/LandingDataContext";
import { PriceSection } from "@/components/landing/PriceSection";
import { TestimonialsSection } from "@/components/landing/TestimonialsSection";

export default function LandingHomePage() {
  const { plans, designs, designs2 } = useLandingData();

  return (
    <div className="min-h-screen overflow-hidden" dir="rtl">
      <HeroSection />
      <BentoFeatures />
      <StepsSection />
      <DesignsSection designs={designs} designs2={designs2} />
      <PriceSection plans={plans} />
      <TestimonialsSection />
      <CtaSection />
    </div>
  );
}
