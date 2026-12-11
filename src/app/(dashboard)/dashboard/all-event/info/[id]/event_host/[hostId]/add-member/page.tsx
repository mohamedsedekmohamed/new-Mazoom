"use client";

import { use } from "react";
import { EventSubPage, eventHostsHref } from "@/components/events/hosts/EventSubPage";
import { AddHostMembersForm } from "@/components/events/hosts/EventHostForms";

export default function Page({ params }: { params: Promise<{ id: string; hostId: string }> }) {
  const { id, hostId } = use(params);
  return (
    <EventSubPage eventId={id} title="إضافة مدعوين" backHref={eventHostsHref(id)} allowedRoles={["admin", "employee"]}>
      <AddHostMembersForm eventId={id} hostId={hostId} />
    </EventSubPage>
  );
}
