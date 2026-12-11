"use client";

import React from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { FileSpreadsheet } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks/usePagination";
import { customEventsService } from "@/services/customEvents.service";
import { GUESTS_KEYS, guestsService } from "@/services/guests.service";
import type { EventUserItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { exportToExcel } from "@/utils/excelExport";
import { cn } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input } from "@/components/ui/Input";

type Row = EventUserItem & { confirm_count?: number; apologize_count?: number };

/**
 * Port of Privateinvitations/Event/UserList.jsx ("دخول المناسبة" tab):
 * GET /admin/custom_events/:id/event-users · export GET /admin/custom_events/:id/all_event_users
 */
export const CustomUserListTab: React.FC<{ eventId: string }> = ({ eventId }) => {
  const { page, setPage, search, setSearch } = usePagination(1);
  const debounced = useDebounce(search, 350);

  const query = useQuery({
    queryKey: GUESTS_KEYS.eventUsers(eventId, page, debounced, true),
    queryFn: () => guestsService.getEventUsers(eventId, page, debounced, true),
  });

  const exportMutation = useMutation({
    mutationFn: () => customEventsService.getAllEventUsersExport(eventId),
    onSuccess: (rows) =>
      exportToExcel({
        data: rows,
        fileName: `event_${eventId}_users`,
        sheetName: "Users",
        columns: [
          { header: "Name", accessor: (r) => r.name },
          { header: "Mobile", accessor: (r) => r.mobile || "N/A" },
          { header: "ScanCount", accessor: (r) => r.scan_count },
          { header: "users_count", accessor: (r) => r.users_count },
          { header: "accept_count", accessor: (r) => r.confirm_count },
        ],
      }),
    onError: (err) => toast.error(parseApiError(err, "حدث خطأ أثناء تنزيل الملف").message),
  });

  const columns: ColumnDef<Row>[] = [
    { header: "اسم المدعو", accessorKey: "name" },
    { header: "رقم الهاتف", render: (r) => <span dir="ltr">{r.mobile}</span> },
    {
      header: "تاريخ الحضور",
      render: (r) => (r.scan_at?.[0] ? new Date(r.scan_at[0]).toLocaleString("en-EG") : "—"),
    },
    {
      header: "الإحصائيات",
      render: (r) => (
        <div className="flex flex-wrap gap-1 text-xs">
          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700">العدد: {r.users_count ?? 0}</span>
          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">تأكيد: {r.confirm_count ?? 0}</span>
          <span className="px-2 py-0.5 rounded bg-red-50 text-red-600">اعتذار: {r.apologize_count ?? 0}</span>
          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-600">مسح: {r.scan_count ?? 0}</span>
        </div>
      ),
    },
    {
      header: "حالة الحضور",
      render: (r) => (
        <span className={cn("px-2 py-1 rounded-lg text-xs font-bold", r.scan === "yes" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500")}>
          {r.scan === "yes" ? "تم الحضور" : "لم يتم الحضور"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="max-w-sm w-full">
          <Input placeholder="بحث بالاسم أو الجوال..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {/* Legacy: the export button only showed when the page had rows */}
        {(query.data?.data?.length ?? 0) > 0 && (
          <Button
            variant="outline"
            isLoading={exportMutation.isPending}
            onClick={() => exportMutation.mutate()}
            leftIcon={<FileSpreadsheet className="w-4 h-4 text-emerald-600" />}
          >
            تصدير Excel
          </Button>
        )}
      </div>
      {query.isError ? (
        <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <DataTable
          data={(query.data?.data ?? []) as Row[]}
          columns={columns}
          meta={query.data?.meta}
          onPageChange={setPage}
          isLoading={query.isLoading}
          keyExtractor={(r) => r.id}
        />
      )}
    </div>
  );
};
