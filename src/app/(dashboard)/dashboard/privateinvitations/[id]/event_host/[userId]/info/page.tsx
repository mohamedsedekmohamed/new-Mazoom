"use client";

import { use } from "react";
import { PrivateSubPage } from "@/components/events/private/PrivateSubPage";
import { EventHostInfoView } from "@/components/events/private/EventHostViews";

export default function Page({ params }: { params: Promise<{ id: string; userId: string }> }) {
  const { id, userId } = use(params);
  return (
    <PrivateSubPage
      eventId={id}
      title="معلومات صاحب المناسبة"
      backHref={`/dashboard/privateinvitations/${id}/event_host`}
      allowedRoles={["admin", "employee"]}
    >
      <EventHostInfoView userId={userId} />
    </PrivateSubPage>
  );
}
