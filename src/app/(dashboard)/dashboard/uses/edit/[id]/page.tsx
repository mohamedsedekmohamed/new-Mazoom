"use client";

import { use } from "react";
import { USE_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { UseItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function EditAppUsePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <CrudFormPage<UseItem>
      resourceKey="app-uses"
      title="تعديل شرح الاستخدام"
      backHref="/dashboard/uses"
      allowedRoles={["admin", "employee"]}
      itemId={id}
      fields={USE_FORM_FIELDS}
      fetchById={adminService.uses.getById}
      updateItem={adminService.uses.update}
    />
  );
}
