"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Bell, FileSpreadsheet } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks/usePagination";
import {
  CUSTOM_EVENTS_KEYS,
  customEventsService,
  type CustomCountKind,
  type CustomCountUser,
} from "@/services/customEvents.service";
import { parseApiError } from "@/utils/apiError";
import { exportToExcel } from "@/utils/excelExport";
import { Button } from "@/components/ui/Button";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input } from "@/components/ui/Input";
import { CustomReminderModal } from "@/components/events/private/CustomReminderModal";

const SHEET: Record<CustomCountKind, { sheet: string; file: (id: string) => string }> = {
  confirm_count: { sheet: "Confirm Count", file: (id) => `event_${id}_confirm_count` },
  apologize_count: { sheet: "Apologize Messages", file: (id) => `apologize_messages_${id}` },
  qr_count: { sheet: "Confirm Count", file: (id) => `event_${id}_qr_count` },
};

/**
 * Port of ConfirmCount.jsx / ApologizeCount.jsx / QRUser.jsx — they differ only by endpoint,
 * response key, export endpoint and (confirm only) the reminder action.
 */
export const CustomCountListView: React.FC<{ eventId: string; kind: CustomCountKind }> = ({
  eventId,
  kind,
}) => {
  const { page, setPage, search, setSearch } = usePagination(1);
  const debounced = useDebounce(search, 350);
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);
  const [reminderIds, setReminderIds] = useState<Array<string | number> | null>(null);
  const canRemind = kind === "confirm_count";

  const query = useQuery({
    queryKey: CUSTOM_EVENTS_KEYS.counts(kind, eventId, page, debounced),
    queryFn: () => customEventsService.getCountList(kind, eventId, page, debounced),
  });

  const exportMutation = useMutation({
    mutationFn: () => customEventsService.getCountExport(kind, eventId),
    onSuccess: (rows) =>
      exportToExcel({
        data: rows,
        fileName: SHEET[kind].file(eventId),
        sheetName: SHEET[kind].sheet,
        columns: [
          { header: "Name", accessor: (r) => r.name },
          { header: "Mobile", accessor: (r) => r.mobile },
          { header: "UsersCount", accessor: (r) => r.users_count },
          { header: "ConfirmCount", accessor: (r) => r.confirm_count },
          { header: "ApologizeCount", accessor: (r) => r.apologize_count },
          { header: "ScanCount", accessor: (r) => r.scan_count },
        ],
      }),
    onError: (err) => toast.error(parseApiError(err, "حدث خطأ أثناء تنزيل الملف").message),
  });

  const columns: ColumnDef<CustomCountUser>[] = [
    { header: "اسم المدعو", accessorKey: "name" },
    { header: "رقم الهاتف", accessorKey: "mobile" },
    {
      header: "الإحصائيات",
      render: (r) => (
        <div className="flex flex-wrap gap-1.5 text-xs">
          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700">العدد: {r.users_count ?? 0}</span>
          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">تأكيد: {r.confirm_count ?? 0}</span>
          <span className="px-2 py-0.5 rounded bg-red-50 text-red-600">اعتذار: {r.apologize_count ?? 0}</span>
          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-600">مسح: {r.scan_count ?? 0}</span>
        </div>
      ),
    },
    ...(canRemind
      ? [
          {
            header: "تذكير",
            render: (r: CustomCountUser) => (
              <button
                type="button"
                onClick={() => setReminderIds([r.id])}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-500 hover:text-white text-xs font-bold cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                تذكير
              </button>
            ),
          } as ColumnDef<CustomCountUser>,
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="max-w-sm w-full">
          <Input placeholder="بحث بالاسم أو الجوال..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-2">
          {canRemind && selectedIds.length > 0 && (
            <Button leftIcon={<Bell className="w-4 h-4" />} onClick={() => setReminderIds(selectedIds)}>
              إرسال تذكير ({selectedIds.length})
            </Button>
          )}
          <Button
            variant="outline"
            isLoading={exportMutation.isPending}
            onClick={() => exportMutation.mutate()}
            leftIcon={<FileSpreadsheet className="w-4 h-4 text-emerald-600" />}
          >
            تصدير Excel
          </Button>
        </div>
      </div>

      {query.isError ? (
        <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <DataTable
          data={query.data?.data ?? []}
          columns={columns}
          meta={query.data?.meta}
          onPageChange={setPage}
          isLoading={query.isLoading}
          keyExtractor={(r) => r.id}
          selectable={canRemind}
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
        />
      )}

      <CustomReminderModal
        eventId={eventId}
        userIds={reminderIds ?? []}
        isOpen={reminderIds !== null}
        onClose={() => setReminderIds(null)}
        onSent={() => setSelectedIds([])}
      />
    </div>
  );
};
