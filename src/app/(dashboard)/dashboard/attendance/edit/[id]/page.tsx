"use client";

import { use } from "react";
import { ATTENDANCE_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { AttendanceRecord } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function EditAttendancePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <CrudFormPage<AttendanceRecord>
      resourceKey="attendance"
      title="تعديل جدول الحضور"
      backHref="/dashboard/attendance"
      allowedRoles={["admin"]}
      itemId={id}
      fields={ATTENDANCE_FORM_FIELDS}
      fetchById={adminService.attendance.getById}
      updateItem={adminService.attendance.update}
    />
  );
}
