"use client";

import { COUNTRY_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { CountryItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function AddCountryPage() {
  return (
    <CrudFormPage<CountryItem>
      resourceKey="countries"
      title="إضافة دولة جديدة"
      backHref="/dashboard/countries-event"
      allowedRoles={["admin", "employee"]}
      fields={COUNTRY_FORM_FIELDS}
      createItem={adminService.countries.create}
    />
  );
}
