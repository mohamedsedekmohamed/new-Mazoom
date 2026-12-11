"use client";

import { use } from "react";
import { MOBILE_CODE_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { MobileCodeItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function EditMobileCodePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <CrudFormPage<MobileCodeItem>
      resourceKey="mobile-codes"
      title="تعديل كود الدولة"
      backHref="/dashboard/code"
      allowedRoles={["admin", "employee"]}
      itemId={id}
      fields={MOBILE_CODE_FORM_FIELDS}
      fetchById={adminService.mobileCodes.getById}
      updateItem={adminService.mobileCodes.update}
    />
  );
}
