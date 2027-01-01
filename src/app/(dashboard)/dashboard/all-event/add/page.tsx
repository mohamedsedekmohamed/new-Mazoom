"use client";

import { use } from "react";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { EventFormView } from "@/components/events/EventFormView";
import { eventSendingType } from "@/services/events.service";

export default function AddAllEventPage({
  searchParams,
}: {
  searchParams: Promise<{ sending_type?: string | string[] }>;
}) {
  // The events page opens this with the current section: ?sending_type=new_send | old_send
  const { sending_type } = use(searchParams);
  return (
    <RoleGuard allowedRoles={["admin", "employee"]}>
      <EventFormView mode="add" backHref="/dashboard/all-event" defaultSendingType={eventSendingType(sending_type)} />
    </RoleGuard>
  );
}
