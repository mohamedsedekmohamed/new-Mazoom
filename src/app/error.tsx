"use client"; // Error boundaries must be Client Components

import Link from "next/link";
import { ErrorFallback } from "@/components/ui/ErrorFallback";

/** Error boundary for pages outside the dashboard (landing site, login, guest invitation pages) */
export default function RouteError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-2 px-4">
      <ErrorFallback
        message="حدث خطأ غير متوقع أثناء عرض الصفحة. حاول مرة أخرى، وإذا تكرر ارجع للصفحة الرئيسية."
        onRetry={() => retry()}
      />
      <Link href="/" className="text-sm font-semibold text-primary hover:underline">
        العودة للصفحة الرئيسية
      </Link>
    </main>
  );
}
