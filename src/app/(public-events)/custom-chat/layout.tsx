import { guestMetadata } from "@/constants/seo";

export const metadata = guestMetadata("محادثة المناسبة", "أرسل رسالتك لصاحب المناسبة عبر معزوم.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
