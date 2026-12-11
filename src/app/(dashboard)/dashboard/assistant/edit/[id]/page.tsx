"use client";

import { use } from "react";
import { ASSISTANT_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { AssistantItem } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function EditAssistantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <CrudFormPage<AssistantItem>
      resourceKey="assistants"
      title="تعديل بيانات الموظف"
      backHref="/dashboard/assistant"
      allowedRoles={["admin", "employee"]}
      itemId={id}
      fields={ASSISTANT_FORM_FIELDS}
      fetchById={adminService.assistants.getById}
      updateItem={adminService.assistants.update}
      mapInitialValues={(item) => ({
        name: item.name ?? "",
        mobile_code: item.mobile_code ?? "",
        mobile: item.mobile ?? "",
        user_type: item.user_type ?? item.role ?? "employee",
        employee_gender: item.employee_gender ?? "",
        salary: item.salary !== undefined && item.salary !== null ? String(item.salary) : "",
        holiday: item.holiday ?? "",
        appointment_from: item.appointment_from ? item.appointment_from.slice(0, 5) : "",
        appointment_to: item.appointment_to ? item.appointment_to.slice(0, 5) : "",
        email: item.email ?? "",
        password: "",
        negotation_status: item.negotation_status == 1 ? "1" : "0",
      })}
    />
  );
}
