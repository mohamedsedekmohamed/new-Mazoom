"use client";

import { use } from "react";
import { VoiceReplyView } from "@/components/guest/VoiceReplyView";

export default function VoiceReplyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <VoiceReplyView uuId={id} />;
}
