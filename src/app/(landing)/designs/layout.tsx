import { landingMetadata } from "@/constants/seo";

export const metadata = landingMetadata("/designs", "التصاميم", "اختر تصميم دعوتك من تصاميم معزوم الجاهزة أو اطلب تصميماً خاصاً لمناسبتك.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
