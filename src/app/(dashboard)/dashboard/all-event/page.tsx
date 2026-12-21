"use client";

import { EventListView } from "@/components/events/EventListView";

export default function AllEventsPage() {
  return (
    <EventListView
      scope="all"
      title="مناسباتي"
      basePath="/dashboard/all-event"
    />
  );
}
