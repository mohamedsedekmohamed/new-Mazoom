"use client"; // Error boundaries must be Client Components

import { ErrorFallback } from "@/components/ui/ErrorFallback";

/** Dashboard pages: renders inside the dashboard layout, so the sidebar and header stay usable after a crash */
export default function DashboardError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <ErrorFallback
      message="حدث خطأ غير متوقع في هذه الصفحة. حاول مرة أخرى أو انتقل لصفحة أخرى من القائمة."
      onRetry={() => retry()}
    />
  );
}
