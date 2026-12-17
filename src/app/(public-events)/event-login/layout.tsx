import { guestMetadata } from "@/constants/seo";

export const metadata = guestMetadata("دعوتك من معزوم", "لديك دعوة لمناسبة 💌 افتح الرابط لعرض الدعوة وتأكيد حضورك.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
