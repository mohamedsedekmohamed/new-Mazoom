"use client";

import { DESIGN_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { DesignItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function AddAppDesignPage() {
  return (
    <CrudFormPage<DesignItem>
      resourceKey="app-designs"
      title="إضافة تصميم تطبيق"
      backHref="/dashboard/desginsapp"
      allowedRoles={["admin"]}
      useFormData
      fields={DESIGN_FORM_FIELDS}
      createItem={adminService.appDesigns.create}
    />
  );
}
