"use client";

import { use } from "react";
import { EventSubPage } from "@/components/events/hosts/EventSubPage";
import { EventHostsListView } from "@/components/events/hosts/EventHostsListView";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <EventSubPage eventId={id} title="أصحاب الحدث" backHref={`/dashboard/all-event/info/${id}`}>
      <EventHostsListView eventId={id} />
    </EventSubPage>
  );
}
