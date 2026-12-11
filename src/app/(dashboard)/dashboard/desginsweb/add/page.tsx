"use client";

import { DESIGN_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { DesignItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function AddWebDesignPage() {
  return (
    <CrudFormPage<DesignItem>
      resourceKey="web-designs"
      title="إضافة تصميم ويب"
      backHref="/dashboard/desginsweb"
      allowedRoles={["admin"]}
      useFormData
      fields={DESIGN_FORM_FIELDS}
      createItem={adminService.webDesigns.create}
    />
  );
}
