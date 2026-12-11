"use client";

import { use } from "react";
import { EventSubPage, eventHostsHref } from "@/components/events/hosts/EventSubPage";
import { EventHostInfoView } from "@/components/events/private/EventHostViews";

export default function Page({ params }: { params: Promise<{ id: string; hostId: string }> }) {
  const { id, hostId } = use(params);
  return (
    <EventSubPage eventId={id} title="بيانات الشخص" backHref={eventHostsHref(id)}>
      <EventHostInfoView userId={hostId} />
    </EventSubPage>
  );
}
