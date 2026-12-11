"use client";

import { useLandingData } from "@/components/landing/LandingDataContext";
import { PriceSection } from "@/components/landing/PriceSection";

export default function PricingPage() {
  const { plans } = useLandingData();

  return <PriceSection plans={plans} />;
}
