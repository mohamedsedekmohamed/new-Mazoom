"use client";

import { use } from "react";
import { EventSubPage, eventHostsHref } from "@/components/events/hosts/EventSubPage";
import { EditEventHostForm } from "@/components/events/hosts/EventHostForms";

export default function Page({ params }: { params: Promise<{ id: string; hostId: string }> }) {
  const { id, hostId } = use(params);
  return (
    <EventSubPage eventId={id} title="تعديل بيانات المضيف" backHref={eventHostsHref(id)}>
      <EditEventHostForm eventId={id} hostId={hostId} />
    </EventSubPage>
  );
}
