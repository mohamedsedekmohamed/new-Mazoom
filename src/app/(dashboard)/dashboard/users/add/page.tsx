"use client";

import { USER_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { ClientUserItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function AddUserPage() {
  return (
    <CrudFormPage<ClientUserItem>
      resourceKey="users"
      title="إضافة عميل جديد"
      backHref="/dashboard/users"
      allowedRoles={["admin", "employee"]}
      fields={USER_FORM_FIELDS}
      createItem={adminService.users.create}
    />
  );
}
