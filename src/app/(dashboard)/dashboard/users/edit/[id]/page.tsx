"use client";

import { use } from "react";
import { USER_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { ClientUserItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <CrudFormPage<ClientUserItem>
      resourceKey="users"
      title="تعديل بيانات العميل"
      backHref="/dashboard/users"
      allowedRoles={["admin", "employee"]}
      itemId={id}
      fields={USER_FORM_FIELDS}
      fetchById={adminService.users.getById}
      updateItem={adminService.users.update}
    />
  );
}
