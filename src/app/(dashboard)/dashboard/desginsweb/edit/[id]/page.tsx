"use client";

import { use } from "react";
import { DESIGN_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { DesignItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function EditWebDesignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <CrudFormPage<DesignItem>
      resourceKey="web-designs"
      title="تعديل تصميم الويب"
      backHref="/dashboard/desginsweb"
      allowedRoles={["admin"]}
      itemId={id}
      useFormData
      fields={DESIGN_FORM_FIELDS}
      fetchById={adminService.webDesigns.getById}
      updateItem={adminService.webDesigns.update}
    />
  );
}
