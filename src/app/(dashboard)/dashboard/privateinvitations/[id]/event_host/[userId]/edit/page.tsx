"use client";

import { use } from "react";
import { PrivateSubPage } from "@/components/events/private/PrivateSubPage";
import { EditEventHostView } from "@/components/events/private/EventHostViews";

export default function Page({ params }: { params: Promise<{ id: string; userId: string }> }) {
  const { id, userId } = use(params);
  return (
    <PrivateSubPage
      eventId={id}
      title="تعديل كلمة مرور المضيف"
      backHref={`/dashboard/privateinvitations/${id}/event_host`}
      allowedRoles={["admin", "employee"]}
    >
      <EditEventHostView eventId={id} userId={userId} />
    </PrivateSubPage>
  );
}
