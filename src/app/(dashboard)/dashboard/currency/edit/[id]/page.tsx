"use client";

import { use } from "react";
import { CURRENCY_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { CurrencyItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function EditCurrencyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <CrudFormPage<CurrencyItem>
      resourceKey="currencies"
      title="تعديل العملة"
      backHref="/dashboard/currency"
      allowedRoles={["admin"]}
      itemId={id}
      fields={CURRENCY_FORM_FIELDS}
      fetchById={adminService.currencies.getById}
      updateItem={adminService.currencies.update}
    />
  );
}
