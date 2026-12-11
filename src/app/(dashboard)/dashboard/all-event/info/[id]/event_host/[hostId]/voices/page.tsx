"use client";

import { use } from "react";
import { EventSubPage, eventHostsHref } from "@/components/events/hosts/EventSubPage";
import { EventReportVoicesView } from "@/components/events/report/EventReportMessagesView";

export default function Page({ params }: { params: Promise<{ id: string; hostId: string }> }) {
  const { id, hostId } = use(params);
  return (
    <EventSubPage eventId={id} title="صوت التهنئة" backHref={eventHostsHref(id)}>
      <EventReportVoicesView eventId={id} hostUserId={hostId} />
    </EventSubPage>
  );
}
