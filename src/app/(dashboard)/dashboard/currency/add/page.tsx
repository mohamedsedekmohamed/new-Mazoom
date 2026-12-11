"use client";

import { CURRENCY_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { CurrencyItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function AddCurrencyPage() {
  return (
    <CrudFormPage<CurrencyItem>
      resourceKey="currencies"
      title="إضافة عملة جديدة"
      backHref="/dashboard/currency"
      allowedRoles={["admin"]}
      fields={CURRENCY_FORM_FIELDS}
      createItem={adminService.currencies.create}
    />
  );
}
