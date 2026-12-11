"use client";

import { use } from "react";
import { EventWorkspaceView } from "@/components/events/EventWorkspaceView";

export default function AllEventInfoWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <EventWorkspaceView eventId={id} />;
}
