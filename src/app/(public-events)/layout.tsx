"use client";

import React from "react";
import { useLandingSurfaceIsolation } from "@/hooks/useSurfaceGuard";

export default function PublicEventsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  useLandingSurfaceIsolation();

  return <div className="landing-surface min-h-screen">{children}</div>;
}
