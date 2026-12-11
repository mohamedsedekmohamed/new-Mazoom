"use client";

import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { EventFormView } from "@/components/events/EventFormView";

export default function AddAllEventPage() {
  return (
    <RoleGuard allowedRoles={["admin", "employee"]}>
      <EventFormView mode="add" backHref="/dashboard/all-event" />
    </RoleGuard>
  );
}
