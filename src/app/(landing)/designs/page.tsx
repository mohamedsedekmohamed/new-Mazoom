"use client";

import Image from "next/image";
import { DesignsSection } from "@/components/landing/DesignsSection";
import { useLandingData } from "@/components/landing/LandingDataContext";

export default function DesignsPage() {
  const { designs } = useLandingData();

  return (
    <div className="relative">
      <div className="w-full relative overflow-hidden max-h-[420px]">
        <Image
          src="/assets/1.webp"
          alt="تصاميم معزوم"
          width={1440}
          height={420}
          className="w-full h-auto object-cover"
          priority
        />
      </div>
      <DesignsSection designs={designs} />
    </div>
  );
}
