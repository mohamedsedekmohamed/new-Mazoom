"use client";

import { Suspense, use } from "react";
import { GuestPortalView } from "@/components/guest/GuestPortalView";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

export default function EventLoginPage({
  params,
}: {
  params: Promise<{ userCode: string }>;
}) {
  const { userCode } = use(params);

  return (
    <Suspense fallback={<LoadingSpinner fullScreen text="جاري التحميل..." />}>
      <GuestPortalView userCode={userCode} isCustom={false} />
    </Suspense>
  );
}
