"use client";

import { USE_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { UseItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function AddAppUsePage() {
  return (
    <CrudFormPage<UseItem>
      resourceKey="app-uses"
      title="إضافة شرح استخدام جديد"
      backHref="/dashboard/uses"
      allowedRoles={["admin", "employee"]}
      fields={USE_FORM_FIELDS}
      createItem={adminService.uses.create}
    />
  );
}
