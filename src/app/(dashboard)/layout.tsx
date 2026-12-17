import React from "react";
import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/constants/seo";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";

export const metadata: Metadata = { title: "لوحة التحكم", robots: PRIVATE_PAGE };

export default function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardLayout>{children}</DashboardLayout>;
}
