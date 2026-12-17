import { landingMetadata } from "@/constants/seo";

export const metadata = landingMetadata("/services", "الخدمات", "إرسال الدعوات عبر واتساب، تأكيد الحضور، رسائل التذكير والتهنئة، ودخول الضيوف عبر QR Code.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
