"use client";

import { use } from "react";
import { SubscriberOrderForm } from "@/components/dashboard/SubscriberOrderForm";

export default function AddUserSubscriberPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <SubscriberOrderForm mode="add" userId={id} />;
}
