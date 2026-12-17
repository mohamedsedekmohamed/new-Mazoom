import { landingMetadata } from "@/constants/seo";

export const metadata = landingMetadata("/contact", "تواصل معنا", "تواصل مع فريق معزوم للاستفسار عن الدعوات الإلكترونية وتنظيم مناسبتك.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
