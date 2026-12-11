"use client";

import { use } from "react";
import { EventSubPage, eventHostsHref } from "@/components/events/hosts/EventSubPage";
import { EventHostGuestsView } from "@/components/events/hosts/EventHostGuestsView";

export default function Page({ params }: { params: Promise<{ id: string; hostId: string }> }) {
  const { id, hostId } = use(params);
  return (
    <EventSubPage eventId={id} title="مدعوين صاحب المناسبة" backHref={eventHostsHref(id)}>
      <EventHostGuestsView eventId={id} hostId={hostId} />
    </EventSubPage>
  );
}
