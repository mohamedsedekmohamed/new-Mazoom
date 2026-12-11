"use client";

import { RESERVATION_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { ReservationItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function AddReservationPage() {
  return (
    <CrudFormPage<ReservationItem>
      resourceKey="reservations"
      title="إضافة حجز جديد"
      backHref="/dashboard/reservation"
      allowedRoles={["admin", "employee"]}
      useFormData
      fields={RESERVATION_FORM_FIELDS}
      createItem={adminService.reservations.create}
    />
  );
}
