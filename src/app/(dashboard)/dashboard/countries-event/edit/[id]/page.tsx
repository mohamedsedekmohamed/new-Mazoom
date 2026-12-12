"use client";

import { use } from "react";
import { COUNTRY_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { CountryItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function EditCountryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <CrudFormPage<CountryItem>
      resourceKey="countries"
      title="تعديل بيانات الدولة"
      backHref="/dashboard/countries-event"
      allowedRoles={["admin", "employee"]}
      itemId={id}
      fields={COUNTRY_FORM_FIELDS}
      mapInitialValues={(c) => ({
        name: c.name ?? "",
        time_zone: c.time_zone ?? "",
        status: c.status === true || c.status === 1 || c.status === "1" ? "1" : "0",
      })}
      fetchById={adminService.countries.getById}
      updateItem={adminService.countries.update}
    />
  );
}
