"use client";

import { MOBILE_CODE_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { MobileCodeItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function AddMobileCodePage() {
  return (
    <CrudFormPage<MobileCodeItem>
      resourceKey="mobile-codes"
      title="إضافة كود دولة جديد"
      backHref="/dashboard/code"
      allowedRoles={["admin", "employee"]}
      fields={MOBILE_CODE_FORM_FIELDS}
      createItem={adminService.mobileCodes.create}
    />
  );
}
