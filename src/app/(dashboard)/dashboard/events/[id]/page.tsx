"use client";

import { use } from "react";
import { EventWorkspaceView } from "@/components/events/EventWorkspaceView";

export default function EventWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <EventWorkspaceView eventId={id} />;
}
