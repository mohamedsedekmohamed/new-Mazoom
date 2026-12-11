"use client";

import { PHONE_SETTING_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { PhoneSettingItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function AddPhoneSettingPage() {
  return (
    <CrudFormPage<PhoneSettingItem>
      resourceKey="phone-settings"
      title="إضافة إعداد هاتف جديد"
      backHref="/dashboard/phone-setting"
      allowedRoles={["admin", "employee"]}
      fields={PHONE_SETTING_FORM_FIELDS}
      createItem={adminService.phoneSettings.create}
    />
  );
}
