"use client";

import { use } from "react";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { EventFormView } from "@/components/events/EventFormView";

export default function EditAllEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <RoleGuard allowedRoles={["admin", "employee"]}>
      <EventFormView mode="edit" eventId={id} backHref="/dashboard/all-event" />
    </RoleGuard>
  );
}
