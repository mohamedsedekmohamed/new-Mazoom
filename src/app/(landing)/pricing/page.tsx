"use client";

import { CtaSection } from "@/components/landing/HomeSections";
import { useLandingData } from "@/components/landing/LandingDataContext";
import { PriceSection } from "@/components/landing/PriceSection";

export default function PricingPage() {
  const { plans } = useLandingData();

  return (
    <div dir="rtl">
      <PriceSection plans={plans} />
      <CtaSection />
    </div>
  );
}
