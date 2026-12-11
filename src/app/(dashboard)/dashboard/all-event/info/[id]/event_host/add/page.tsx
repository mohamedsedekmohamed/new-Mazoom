"use client";

import { use } from "react";
import { EventSubPage, eventHostsHref } from "@/components/events/hosts/EventSubPage";
import { AddEventHostForm } from "@/components/events/hosts/EventHostForms";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <EventSubPage eventId={id} title="إضافة مضيف للحدث" backHref={eventHostsHref(id)}>
      <AddEventHostForm eventId={id} />
    </EventSubPage>
  );
}
