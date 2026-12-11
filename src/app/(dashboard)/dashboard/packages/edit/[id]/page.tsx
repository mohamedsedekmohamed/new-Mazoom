"use client";

import { use } from "react";
import { PACKAGE_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { PackageItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function EditPackagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <CrudFormPage<PackageItem>
      resourceKey="packages"
      title="تعديل الباقة"
      backHref="/dashboard/packages"
      allowedRoles={["admin", "employee"]}
      itemId={id}
      useFormData
      fields={PACKAGE_FORM_FIELDS}
      fetchById={adminService.packages.getById}
      updateItem={adminService.packages.update}
    />
  );
}
