import { landingMetadata } from "@/constants/seo";

export const metadata = landingMetadata("/pricing", "الأسعار", "باقات معزوم للدعوات الإلكترونية حسب عدد الضيوف وحجم المناسبة.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
