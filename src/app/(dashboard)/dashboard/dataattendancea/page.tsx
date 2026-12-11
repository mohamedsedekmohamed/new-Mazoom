"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ClipboardList, Edit2, MapPin, Trash2 } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks/usePagination";
import { adminService } from "@/services/admin.service";
import type { AttendanceRecord } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { CrudHeader } from "@/components/ui/CrudHeader";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Modal } from "@/components/ui/Modal";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

interface AttendanceDataRow extends AttendanceRecord {
  router_ip?: string;
  locations?: Array<{ lat: number; lng: number }>;
}

export default function AttendanceDataPage() {
  const queryClient = useQueryClient();
  const { t } = useLocale();
  const { page, setPage, search, setSearch } = usePagination(1);
  const debouncedSearch = useDebounce(search, 350);
  const [deleteTarget, setDeleteTarget] = useState<AttendanceDataRow | null>(null);
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [coordsModal, setCoordsModal] = useState<
    Array<{ lat: number; lng: number }> | null
  >(null);

  const query = useQuery({
    queryKey: ["crud", "attendance-data", page, debouncedSearch],
    queryFn: () => adminService.attendanceData.list(page, debouncedSearch),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.attendanceData.destroy(id),
    onSuccess: (_d, deletedId) => {
      toast.success(t.common.deletedSuccess);
      setDeleteTarget(null);
      setSelectedIds((prev) => prev.filter((item) => String(item) !== String(deletedId)));
      void queryClient.invalidateQueries({ queryKey: ["crud", "attendance-data"] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: Array<string | number>) =>
      adminService.attendanceData.multiDelete(ids),
    onSuccess: () => {
      toast.success(t.common.deletedSuccess);
      setBulkDeleteOpen(false);
      setSelectedIds([]);
      void queryClient.invalidateQueries({ queryKey: ["crud", "attendance-data"] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const rows = (query.data?.data ?? []) as AttendanceDataRow[];

  const columns: ColumnDef<AttendanceDataRow>[] = [
    { header: "#", render: (_r, _i, idx) => idx },
    {
      header: "Router IP",
      render: (r) => r.router_ip || r.assistant_name || "-",
    },
    {
      header: "نقاط الخريطة",
      render: (r) => (
        <button
          type="button"
          onClick={() => setCoordsModal(r.locations ?? [])}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white text-xs font-semibold cursor-pointer transition-colors"
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>عرض ({r.locations?.length ?? 0})</span>
        </button>
      ),
    },
    { header: "التاريخ", accessorKey: "date" },
    {
      header: t.common.actions,
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <Link
            href={`/dashboard/dataattendancea/edit/${r.id}`}
            className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-600 hover:bg-amber-500 hover:text-white transition-colors"
            title={t.common.edit}
          >
            <Edit2 className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            className="p-2 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-500 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
            title={t.common.delete}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <div className="w-full space-y-5">
        <CrudHeader
          title="بيانات ومناطق الحضور"
          icon={<ClipboardList className="w-6 h-6" />}
          totalCount={query.data?.meta?.total ?? rows.length}
          search={search}
          onSearchChange={setSearch}
          onRefresh={() => void query.refetch()}
          addLink="/dashboard/dataattendancea/add"
          addText="إضافة بيانات حضور"
          selectedCount={selectedIds.length}
          onBulkDelete={() => setBulkDeleteOpen(true)}
        />

        {query.isError ? (
          <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <DataTable
            data={rows}
            columns={columns}
            meta={query.data?.meta}
            onPageChange={setPage}
            isLoading={query.isLoading}
            keyExtractor={(r) => r.id}
            selectable
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            onBulkDelete={() => setBulkDeleteOpen(true)}
          />
        )}

        <DeleteModal
          isOpen={Boolean(deleteTarget)}
          itemName={deleteTarget?.router_ip || `#${deleteTarget?.id ?? ""}`}
          isDeleting={deleteMutation.isPending}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => {
            if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
          }}
        />

        <DeleteModal
          isOpen={bulkDeleteOpen}
          message={`هل تريد حذف ${selectedIds.length} سجلات محددة؟`}
          isDeleting={bulkDeleteMutation.isPending}
          onClose={() => setBulkDeleteOpen(false)}
          onConfirm={() => bulkDeleteMutation.mutate(selectedIds)}
        />

        <Modal
          isOpen={Boolean(coordsModal)}
          onClose={() => setCoordsModal(null)}
          title="إحداثيات نقاط الحضور"
          maxWidthClass="max-w-lg"
        >
          {coordsModal && coordsModal.length > 0 ? (
            <div className="space-y-2.5 max-h-[60vh] overflow-y-auto">
              {coordsModal.map((loc, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700"
                >
                  <div className="text-xs font-mono space-x-3 space-x-reverse">
                    <span>Lat: {loc.lat}</span>
                    <span>Lng: {loc.lng}</span>
                  </div>
                  <a
                    href={`https://www.google.com/maps?q=${loc.lat},${loc.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  >
                    خريطة
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 text-center py-6">لا توجد إحداثيات</p>
          )}
        </Modal>
      </div>
    </RoleGuard>
  );
}
