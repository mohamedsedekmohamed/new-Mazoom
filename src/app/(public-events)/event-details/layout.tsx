import { guestMetadata } from "@/constants/seo";

export const metadata = guestMetadata("بطاقة دعوتك من معزوم", "تفاصيل دعوتك: عدد الحضور ورقم الطاولة ورمز الدخول.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
