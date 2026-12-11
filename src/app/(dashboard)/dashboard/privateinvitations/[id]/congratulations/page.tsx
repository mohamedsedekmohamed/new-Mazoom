"use client";

import { use } from "react";
import { PrivateSubPage } from "@/components/events/private/PrivateSubPage";
import { CustomGuestMessagesView } from "@/components/events/private/CustomGuestMessagesView";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <PrivateSubPage eventId={id} title="رسائل التهنئة">
      <CustomGuestMessagesView eventId={id} kind="congratulation" />
    </PrivateSubPage>
  );
}
