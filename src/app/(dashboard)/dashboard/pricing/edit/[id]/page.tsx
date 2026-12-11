"use client";

import { use } from "react";
import { PricingForm } from "@/components/dashboard/PricingForm";

export default function EditPricingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <PricingForm mode="edit" itemId={id} />;
}
