"use client";

import { use, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Calendar, Eye } from "lucide-react";
import { ENV } from "@/constants/env";
import { adminService } from "@/services/admin.service";
import { resolveMediaUrl } from "@/utils/helpers";
import { BackHeader } from "@/components/ui/BackHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

const STATUS_BADGE: Record<string, { label: string; variant: "success" | "danger" | "warning" | "info" }> = {
  present: { label: "حاضر", variant: "success" },
  absent: { label: "غائب", variant: "danger" },
  holiday: { label: "إجازة", variant: "warning" },
  upcoming: { label: "قادم", variant: "info" },
};

export default function AssistantAttendancePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const now = new Date();
  const [month, setMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  );
  const [previewImg, setPreviewImg] = useState<string | null>(null);

  const reportQuery = useQuery({
    queryKey: ["assistant-attendance-report", id, month],
    queryFn: () => adminService.assistants.getAttendanceReport({ month, user_id: id }),
  });

  const data = reportQuery.data;

  return (
    <RoleGuard allowedRoles={["admin", "employee", "scan_employee"]}>
      <div className="w-full space-y-6">
        <BackHeader
          title={`سجل حضور الموظف${data?.user?.name ? `: ${data.user.name}` : ""}`}
          backHref="/dashboard/assistant"
          actions={
            <div className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2">
              <Calendar className="w-4 h-4 text-primary" />
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="bg-transparent text-sm outline-none"
              />
            </div>
          }
        />

        {reportQuery.isLoading ? (
          <LoadingSpinner text="جاري تحميل التقرير الشهري..." />
        ) : reportQuery.isError ? (
          <ErrorFallback
            error={reportQuery.error}
            onRetry={() => void reportQuery.refetch()}
          />
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { label: "حضور فعلي", value: `${data?.present_days ?? 0} يوم` },
                { label: "بالإجازات", value: `${data?.present_days_with_holidays ?? 0} يوم` },
                { label: "الغياب", value: `${data?.absence_days ?? 0} يوم` },
                { label: "التأخير", value: `${data?.late_minutes ?? 0} د` },
                { label: "خروج مبكر", value: `${data?.early_leave_minutes ?? 0} د` },
                { label: "الوقت الإضافي", value: `${data?.overtime_minutes ?? 0} د` },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-4 shadow-sm"
                >
                  <p className="text-xs text-slate-400">{stat.label}</p>
                  <p className="text-xl font-extrabold text-slate-800 dark:text-white mt-1">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              {[
                { label: "الراتب الأساسي", value: data?.basic_salary ?? 0 },
                { label: "المستحق حتى الآن", value: data?.earned_salary_so_far ?? 0 },
                { label: "الإضافات", value: `+${data?.addition_amount ?? 0}` },
                { label: "الخصومات", value: `-${data?.deduction_amount ?? 0}` },
                { label: "الراتب النهائي", value: data?.final_salary ?? 0 },
              ].map((item) => (
                <div
                  key={item.label}
                  className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-4 shadow-sm"
                >
                  <p className="text-xs text-slate-400">{item.label}</p>
                  <p className="text-lg font-black text-primary mt-1">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-x-auto shadow-sm">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 text-right w-12">#</th>
                    <th className="px-4 py-3 text-right">التاريخ</th>
                    <th className="px-4 py-3 text-right">الحالة</th>
                    <th className="px-4 py-3 text-right">الحضور</th>
                    <th className="px-4 py-3 text-right">الانصراف</th>
                    <th className="px-4 py-3 text-right">تأخير</th>
                    <th className="px-4 py-3 text-right">مبكر</th>
                    <th className="px-4 py-3 text-right">إضافي</th>
                    <th className="px-4 py-3 text-center">صورة الحضور</th>
                    <th className="px-4 py-3 text-center">صورة الانصراف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {(data?.daily_details ?? []).map((day, idx) => {
                    const st = STATUS_BADGE[day.status ?? "upcoming"] ?? STATUS_BADGE.upcoming!;
                    return (
                      <tr key={idx}>
                        <td className="px-4 py-3 text-slate-500 tabular-nums">{idx + 1}</td>
                        <td className="px-4 py-3 font-medium">{day.date || "-"}</td>
                        <td className="px-4 py-3">
                          <Badge variant={st.variant}>{st.label}</Badge>
                        </td>
                        <td className="px-4 py-3">{day.check_in || "-"}</td>
                        <td className="px-4 py-3">{day.check_out || "-"}</td>
                        <td className="px-4 py-3">{day.late_minutes ? `${day.late_minutes} د` : "-"}</td>
                        <td className="px-4 py-3">
                          {day.early_leave_minutes ? `${day.early_leave_minutes} د` : "-"}
                        </td>
                        <td className="px-4 py-3">
                          {day.overtime_minutes ? `${day.overtime_minutes} د` : "-"}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {day.image ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewImg(resolveMediaUrl(day.image!, ENV.API_BASE_URL))
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>عرض</span>
                            </button>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {day.second_image ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewImg(resolveMediaUrl(day.second_image!, ENV.API_BASE_URL))
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>عرض</span>
                            </button>
                          ) : (
                            "-"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        <Modal
          isOpen={Boolean(previewImg)}
          onClose={() => setPreviewImg(null)}
          title="معاينة الصورة"
          maxWidthClass="max-w-2xl"
        >
          {previewImg && (
            <img
              src={previewImg}
              alt="Attendance proof"
              className="w-full max-h-[70vh] object-contain rounded-xl"
            />
          )}
        </Modal>
      </div>
    </RoleGuard>
  );
}
