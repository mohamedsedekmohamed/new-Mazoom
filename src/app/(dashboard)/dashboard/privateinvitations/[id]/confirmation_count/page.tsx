"use client";

import { use } from "react";
import { PrivateSubPage } from "@/components/events/private/PrivateSubPage";
import { CustomCountListView } from "@/components/events/private/CustomCountListView";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <PrivateSubPage eventId={id} title="تأكيد الحضور">
      <CustomCountListView eventId={id} kind="confirm_count" />
    </PrivateSubPage>
  );
}
