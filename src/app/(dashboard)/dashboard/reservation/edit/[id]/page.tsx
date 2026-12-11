"use client";

import { use } from "react";
import { RESERVATION_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { ReservationItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function EditReservationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <CrudFormPage<ReservationItem>
      resourceKey="reservations"
      title="تعديل بيانات الحجز"
      backHref="/dashboard/reservation"
      allowedRoles={["admin", "employee"]}
      itemId={id}
      useFormData
      fields={RESERVATION_FORM_FIELDS}
      fetchById={adminService.reservations.getById}
      updateItem={adminService.reservations.update}
    />
  );
}
