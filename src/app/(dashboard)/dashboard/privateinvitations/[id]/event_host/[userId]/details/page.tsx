"use client";

import { use } from "react";
import { PrivateSubPage } from "@/components/events/private/PrivateSubPage";
import { HostDetailsView } from "@/components/events/private/HostDetailsView";

export default function Page({ params }: { params: Promise<{ id: string; userId: string }> }) {
  const { id, userId } = use(params);
  return (
    <PrivateSubPage
      eventId={id}
      title="تفاصيل المناسبة"
      backHref={`/dashboard/privateinvitations/${id}/event_host`}
    >
      <HostDetailsView eventId={id} userId={userId} />
    </PrivateSubPage>
  );
}
