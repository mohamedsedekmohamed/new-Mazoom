"use client";

import { use } from "react";
import { GuestChatView } from "@/components/guest/GuestChatView";

export default function EventChatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <GuestChatView eventCode={id} isCustom={false} />;
}
