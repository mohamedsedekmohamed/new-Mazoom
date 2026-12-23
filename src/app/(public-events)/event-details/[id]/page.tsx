"use client";

import { use } from "react";
import { EventDetailsView } from "@/components/guest/EventDetailsView";

export default function EventDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <EventDetailsView code={id} />;
}
