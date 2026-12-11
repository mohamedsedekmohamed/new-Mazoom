"use client";

import { use } from "react";
import { PrivateSubPage } from "@/components/events/private/PrivateSubPage";
import { CustomVoiceMessagesView } from "@/components/events/private/CustomVoiceMessagesView";

/** Legacy Report/CongratulatioVoice.jsx — optional ?user_id switches to custom_host_voice_msgs */
export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = use(params);
  const userIdParam = use(searchParams).user_id;
  const userId = Array.isArray(userIdParam) ? userIdParam[0] : userIdParam;
  return (
    <PrivateSubPage eventId={id} title="تهنئة صوتية">
      <CustomVoiceMessagesView eventId={id} hostUserId={userId} deletable />
    </PrivateSubPage>
  );
}
