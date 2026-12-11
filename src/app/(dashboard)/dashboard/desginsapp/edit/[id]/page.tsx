"use client";

import { use } from "react";
import { DESIGN_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { DesignItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function EditAppDesignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <CrudFormPage<DesignItem>
      resourceKey="app-designs"
      title="تعديل تصميم التطبيق"
      backHref="/dashboard/desginsapp"
      allowedRoles={["admin"]}
      itemId={id}
      useFormData
      fields={DESIGN_FORM_FIELDS}
      fetchById={adminService.appDesigns.getById}
      updateItem={adminService.appDesigns.update}
    />
  );
}
