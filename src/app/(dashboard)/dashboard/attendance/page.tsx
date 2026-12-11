"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Clock, UserSearch } from "lucide-react";
import { adminService } from "@/services/admin.service";
import type { AttendanceRecord } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { GenericCrudView } from "@/components/dashboard/GenericCrudView";
import { Modal } from "@/components/ui/Modal";

export default function AttendancePage() {
  const [userHistoryModal, setUserHistoryModal] = useState<{
    name?: string;
    records: AttendanceRecord[];
  } | null>(null);
  const [loadingUserId, setLoadingUserId] = useState<number | null>(null);

  const handleViewUserAttendance = async (row: AttendanceRecord) => {
    if (!row.user_id) {
      toast.error("معرف الموظف غير متوفر");
      return;
    }
    try {
      setLoadingUserId(row.id);
      const result = await adminService.attendance.getUserAttendance(row.user_id);
      setUserHistoryModal({ name: row.user?.name, records: result.data });
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setLoadingUserId(null);
    }
  };

  return (
    <>
      <GenericCrudView<AttendanceRecord>
        resourceKey="attendance"
        title="جداول الحضور"
        icon={<Clock className="w-6 h-6" />}
        allowedRoles={["admin"]}
        addHref="/dashboard/attendance/add"
        editHref={(r) => `/dashboard/attendance/edit/${r.id}`}
        service={{
          list: adminService.attendance.list,
          destroy: adminService.attendance.destroy,
          multiDelete: adminService.attendance.multiDelete,
        }}
        getItemLabel={(r) => r.user?.name || r.assistant_name || `#${r.id}`}
        getDetails={(r) => [
          { label: "الموظف", value: r.user?.name || r.assistant_name || "-" },
          { label: "الجوال", value: r.user?.mobile || "-" },
          { label: "من تاريخ", value: r.from_date || "-" },
          { label: "من وقت", value: r.from_time || "-" },
          { label: "إلى تاريخ", value: r.to_date || "-" },
          { label: "إلى وقت", value: r.to_time || "-" },
          { label: "بواسطة الأدمن", value: r.by_admin ? "نعم" : "لا" },
        ]}
        columns={[
          { header: "#", render: (_r, _i, idx) => idx },
          {
            header: "الموظف",
            render: (r) => r.user?.name || r.assistant_name || "-",
          },
          {
            header: "الجوال",
            render: (r) => r.user?.mobile || "-",
          },
          {
            header: "من",
            render: (r) => (
              <div className="text-xs">
                <div>{r.from_date || r.date || "-"}</div>
                {r.from_time && <div className="text-slate-400">{r.from_time}</div>}
              </div>
            ),
          },
          {
            header: "إلى",
            render: (r) => (
              <div className="text-xs">
                <div>{r.to_date || "-"}</div>
                {r.to_time && <div className="text-slate-400">{r.to_time}</div>}
              </div>
            ),
          },
        ]}
        extraRowActions={(row) => (
          <button
            type="button"
            disabled={loadingUserId === row.id}
            onClick={() => void handleViewUserAttendance(row)}
            className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
            title="سجل حضور الموظف"
          >
            <UserSearch className="w-4 h-4" />
          </button>
        )}
      />

      <Modal
        isOpen={Boolean(userHistoryModal)}
        onClose={() => setUserHistoryModal(null)}
        title={`سجل حضور الموظف${userHistoryModal?.name ? `: ${userHistoryModal.name}` : ""}`}
        maxWidthClass="max-w-2xl"
      >
        {userHistoryModal && userHistoryModal.records.length > 0 ? (
          <div className="overflow-x-auto max-h-[60vh]">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/50">
                <tr>
                  <th className="p-2 text-right">التاريخ</th>
                  <th className="p-2 text-right">الحضور</th>
                  <th className="p-2 text-right">الانصراف</th>
                  <th className="p-2 text-right">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {userHistoryModal.records.map((rec, i) => (
                  <tr key={rec.id ?? i}>
                    <td className="p-2">{rec.date || rec.from_date || "-"}</td>
                    <td className="p-2">{rec.attend_time || rec.from_time || "-"}</td>
                    <td className="p-2">{rec.departure_time || rec.to_time || "-"}</td>
                    <td className="p-2">{rec.status || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-400 text-center py-6">لا توجد سجلات حضور مسجلة</p>
        )}
      </Modal>
    </>
  );
}
