"use client";

import { DesignsSection } from "@/components/landing/DesignsSection";
import { HeroSection } from "@/components/landing/HeroSection";
import { useLandingData } from "@/components/landing/LandingDataContext";
import { PriceSection } from "@/components/landing/PriceSection";
import { TestimonialsSection } from "@/components/landing/TestimonialsSection";

export default function LandingHomePage() {
  const { plans, designs } = useLandingData();

  return (
    <div className="min-h-screen bg-[#fcfcfc] overflow-hidden text-gray-800" dir="rtl">
      <HeroSection />
      <PriceSection plans={plans} />
      <TestimonialsSection />
      <DesignsSection designs={designs} />
    </div>
  );
}
