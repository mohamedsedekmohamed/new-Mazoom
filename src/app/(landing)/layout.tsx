import React from "react";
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
      <LandingNavbar />
      <main className="flex-1">{children}</main>
      <LandingFooter />
    </LandingDataProvider>
  );
}
