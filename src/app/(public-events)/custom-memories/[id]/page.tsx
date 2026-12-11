"use client";

import { use } from "react";
import { GuestMemoriesView } from "@/components/guest/GuestMemoriesView";

export default function CustomMemoriesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <GuestMemoriesView eventCode={id} isCustom={true} />;
}
