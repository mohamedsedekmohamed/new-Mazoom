"use client";

import { use } from "react";
import { PHONE_SETTING_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { PhoneSettingItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function EditPhoneSettingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <CrudFormPage<PhoneSettingItem>
      resourceKey="phone-settings"
      title="تعديل إعداد الهاتف"
      backHref="/dashboard/phone-setting"
      allowedRoles={["admin", "employee"]}
      itemId={id}
      fields={PHONE_SETTING_FORM_FIELDS}
      fetchById={adminService.phoneSettings.getById}
      updateItem={adminService.phoneSettings.update}
    />
  );
}
