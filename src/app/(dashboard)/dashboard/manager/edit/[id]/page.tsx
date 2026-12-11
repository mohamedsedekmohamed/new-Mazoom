"use client";

import { use } from "react";
import { MANAGER_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { ManagerItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function EditManagerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <CrudFormPage<ManagerItem>
      resourceKey="managers"
      title="تعديل بيانات المدير"
      backHref="/dashboard/manager"
      allowedRoles={["admin"]}
      itemId={id}
      fields={MANAGER_FORM_FIELDS}
      fetchById={adminService.managers.getById}
      updateItem={adminService.managers.update}
    />
  );
}
