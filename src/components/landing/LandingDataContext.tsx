"use client";

import React, { createContext, useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLandingSurfaceIsolation } from "@/hooks/useSurfaceGuard";
import { LANDING_KEYS, landingService } from "@/services/landing.service";
import type { LandingDesign, LandingPlan } from "@/types";
import { ErrorFallback } from "@/components/ui/ErrorFallback";

interface LandingDataContextValue {
  plans: LandingPlan[];
  designs: LandingDesign[];
  /** GET / → desgns_2 */
  designs2: LandingDesign[];
  isLoading: boolean;
}

const LandingDataContext = createContext<LandingDataContextValue | null>(null);

export const LandingLoader: React.FC = () => (
  <div className="flex flex-col justify-center items-center min-h-[70vh] w-full bg-[#fcfcfc] gap-4">
    <div className="w-12 h-12 rounded-full border-4 border-[#52716b]/20 border-t-[#52716b] animate-spin" />
    <p className="text-sm font-semibold text-[#52716b]">جاري تحميل معزوم...</p>
  </div>
);

export const LandingDataProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  useLandingSurfaceIsolation();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: LANDING_KEYS.home,
    queryFn: landingService.getHomeData,
    staleTime: 10 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <div className="landing-surface min-h-screen" dir="rtl">
        <LandingLoader />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="landing-surface min-h-screen flex items-center justify-center" dir="rtl">
        <ErrorFallback
          error={error}
          message="حدث خطأ في تحميل البيانات. تأكد من الاتصال بالإنترنت وحاول مرة أخرى."
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  return (
    <LandingDataContext.Provider
      value={{
        plans: data?.Pricing ?? [],
        designs: data?.Desgins ?? [],
        designs2: data?.desgns_2 ?? [],
        isLoading,
      }}
    >
      <div className="landing-surface min-h-screen flex flex-col" dir="rtl">
        {children}
      </div>
    </LandingDataContext.Provider>
  );
};

export function useLandingData(): LandingDataContextValue {
  const ctx = useContext(LandingDataContext);
  if (!ctx) {
    throw new Error("useLandingData must be used inside LandingDataProvider");
  }
  return ctx;
}
