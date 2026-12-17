import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/constants/seo";

export const metadata: Metadata = { title: "تسجيل الدخول", robots: PRIVATE_PAGE };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
