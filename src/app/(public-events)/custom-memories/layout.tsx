import { guestMetadata } from "@/constants/seo";

export const metadata = guestMetadata("ذكريات المناسبة", "شارك صورك وذكرياتك من المناسبة عبر معزوم.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
