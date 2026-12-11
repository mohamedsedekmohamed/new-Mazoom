import React from "react";
import { AosProvider } from "@/components/landing/AosProvider";
import { LandingFooter } from "@/components/landing/Footer";
import { LandingDataProvider } from "@/components/landing/LandingDataContext";
import { LandingNavbar } from "@/components/landing/Navbar";

export default function LandingGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LandingDataProvider>
      <AosProvider />
      <div className="landing-root flex min-h-screen flex-col bg-[#fafaf9] text-[#0f1f1e]">
        <LandingNavbar />
        <main className="flex-1">{children}</main>
        <LandingFooter />
      </div>
    </LandingDataProvider>
  );
}
