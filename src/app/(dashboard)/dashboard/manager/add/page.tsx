"use client";

import { MANAGER_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { ManagerItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function AddManagerPage() {
  return (
    <CrudFormPage<ManagerItem>
      resourceKey="managers"
      title="إضافة مدير جديد"
      backHref="/dashboard/manager"
      allowedRoles={["admin"]}
      fields={MANAGER_FORM_FIELDS}
      createItem={adminService.managers.create}
    />
  );
}
