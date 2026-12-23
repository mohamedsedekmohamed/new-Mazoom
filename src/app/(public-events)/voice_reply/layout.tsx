import { guestMetadata } from "@/constants/seo";

export const metadata = guestMetadata("ردّ على تهنئتك من معزوم", "استمع للرد الصوتي على تهنئتك.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
