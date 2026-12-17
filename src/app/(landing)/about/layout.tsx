import { landingMetadata } from "@/constants/seo";

export const metadata = landingMetadata("/about", "من نحن", "تعرّف على معزوم: منصة الدعوات الإلكترونية التي تنظّم مناسبتك من إرسال الدعوة حتى دخول الضيوف.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
