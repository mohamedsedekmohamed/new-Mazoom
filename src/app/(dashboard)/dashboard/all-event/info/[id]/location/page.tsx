"use client";

import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { EVENTS_KEYS, eventsService } from "@/services/events.service";
import { BackHeader } from "@/components/ui/BackHeader";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { EventLocationTab } from "@/components/events/workspace/EventLocationTab";

export default function AllEventLocationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const eventQuery = useQuery({
    queryKey: EVENTS_KEYS.detail(id),
    queryFn: () => eventsService.getEventById(id),
  });

  if (eventQuery.isLoading) return <LoadingSpinner />;
  if (eventQuery.isError || !eventQuery.data) {
    return <ErrorFallback error={eventQuery.error} onRetry={() => void eventQuery.refetch()} />;
  }

  return (
    <div className="w-full space-y-5">
      <BackHeader
        title={`موقع المناسبة: ${eventQuery.data.title}`}
        backHref={`/dashboard/all-event/info/${id}`}
      />
      <EventLocationTab
        event={eventQuery.data}
        onUpdated={() => void eventQuery.refetch()}
      />
    </div>
  );
}
