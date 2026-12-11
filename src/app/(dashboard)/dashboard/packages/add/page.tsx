"use client";

import { PACKAGE_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { PackageItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function AddPackagePage() {
  return (
    <CrudFormPage<PackageItem>
      resourceKey="packages"
      title="إضافة باقة جديدة"
      backHref="/dashboard/packages"
      allowedRoles={["admin", "employee"]}
      useFormData
      fields={PACKAGE_FORM_FIELDS}
      createItem={adminService.packages.create}
    />
  );
}
