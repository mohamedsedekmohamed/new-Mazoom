"use client";

import { ASSISTANT_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { AssistantItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function AddAssistantPage() {
  return (
    <CrudFormPage<AssistantItem>
      resourceKey="assistants"
      title="إضافة موظف / مساعد جديد"
      backHref="/dashboard/assistant"
      allowedRoles={["admin", "employee"]}
      fields={ASSISTANT_FORM_FIELDS}
      createItem={adminService.assistants.create}
    />
  );
}
