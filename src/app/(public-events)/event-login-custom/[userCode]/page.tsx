"use client";

import { Suspense, use } from "react";
import { CustomGuestPortalView } from "@/components/guest/CustomGuestPortalView";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

export default function EventLoginCustomPage({
  params,
}: {
  params: Promise<{ userCode: string }>;
}) {
  const { userCode } = use(params);

  return (
    <Suspense fallback={<LoadingSpinner fullScreen text="جاري التحميل..." />}>
      <CustomGuestPortalView userCode={userCode} />
    </Suspense>
  );
}
