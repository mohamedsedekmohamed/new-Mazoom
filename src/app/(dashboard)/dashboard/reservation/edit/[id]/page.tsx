"use client";

import { use } from "react";
import { ReservationFormView } from "@/components/reservations/ReservationFormView";

export default function EditReservationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <ReservationFormView id={id} />;
}
