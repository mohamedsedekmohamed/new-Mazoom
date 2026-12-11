"use client";

import { EventListView } from "@/components/events/EventListView";

export default function AllEventsPage() {
  return (
    <EventListView
      scope="all"
      title="جميع المناسبات"
      basePath="/dashboard/all-event"
    />
  );
}
