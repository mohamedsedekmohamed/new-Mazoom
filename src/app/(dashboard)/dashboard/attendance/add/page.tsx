"use client";

import { ATTENDANCE_FORM_FIELDS } from "@/constants/crudForms";
import { adminService } from "@/services/admin.service";
import type { AttendanceRecord } from "@/types";
import { CrudFormPage } from "@/components/dashboard/CrudFormPage";

export default function AddAttendancePage() {
  return (
    <CrudFormPage<AttendanceRecord>
      resourceKey="attendance"
      title="إضافة جدول حضور"
      backHref="/dashboard/attendance"
      allowedRoles={["admin"]}
      fields={ATTENDANCE_FORM_FIELDS}
      createItem={adminService.attendance.create}
    />
  );
}
