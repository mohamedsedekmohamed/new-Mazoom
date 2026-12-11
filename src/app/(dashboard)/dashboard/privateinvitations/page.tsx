"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Edit2, Eye, Image as ImageIcon, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { ENV } from "@/constants/env";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/context/LocaleContext";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks/usePagination";
import { EVENTS_KEYS, eventsService, type PrivateEventTab } from "@/services/events.service";
import type { PrivateEventItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { getUserDisplayName } from "@/utils/apiResponse";
import { cn, resolveMediaUrl } from "@/utils/helpers";
import { Badge } from "@/components/ui/Badge";
import { CrudHeader } from "@/components/ui/CrudHeader";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Modal } from "@/components/ui/Modal";

export default function PrivateInvitationsPage() {
  const queryClient = useQueryClient();
  const { role } = useAuth();
  const { t } = useLocale();
  const [activeTab, setActiveTab] = useState<PrivateEventTab>("now");
  const { page, setPage, search, setSearch } = usePagination(1);
  const debouncedSearch = useDebounce(search, 350);
  const [deleteTarget, setDeleteTarget] = useState<PrivateEventItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  // Legacy list asked for confirmation before restoring (ConfirmDeleteModal "هل تريد استرجاع هذه الدعوة؟")
  const [restoreTarget, setRestoreTarget] = useState<PrivateEventItem | null>(null);

  const query = useQuery({
    queryKey: EVENTS_KEYS.privateList(page, debouncedSearch, activeTab),
    queryFn: () => eventsService.getPrivateEvents(page, debouncedSearch, activeTab),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) =>
      eventsService.deletePrivateEvent(id, activeTab === "deleted"),
    onSuccess: (_d, deletedId) => {
      toast.success(t.common.deletedSuccess);
      setDeleteTarget(null);
      setSelectedIds((prev) => prev.filter((item) => String(item) !== String(deletedId)));
      void queryClient.invalidateQueries({ queryKey: ["private-events"] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: Array<string | number>) =>
      eventsService.deleteSelectedPrivateEvents(ids, activeTab === "deleted"),
    onSuccess: () => {
      toast.success(t.common.deletedSuccess);
      setBulkDeleteOpen(false);
      setSelectedIds([]);
      void queryClient.invalidateQueries({ queryKey: ["private-events"] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const restoreMutation = useMutation({
    mutationFn: (id: number) => eventsService.restorePrivateEvent(id),
    onSuccess: () => {
      toast.success("تم استرجاع الدعوة بنجاح");
      setRestoreTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["private-events"] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const canModify = role !== "scan_employee";
  // "support" (support_custom_events) behaves like "now" — the legacy page fetched it but never rendered a table.
  const isActiveLike = activeTab === "now" || activeTab === "support";
  const rows = query.data?.data ?? [];

  const columns: ColumnDef<PrivateEventItem>[] = [
    { header: "#", render: (_r, _i, idx) => idx },
    {
      header: "عنوان الدعوة الخاصة",
      render: (row) => (
        <Link
          href={`/dashboard/privateinvitations/${row.id}`}
          className="font-bold text-primary hover:underline"
        >
          {row.title}
        </Link>
      ),
    },
    { header: "التاريخ", accessorKey: "date" },
    { header: "الموقع", render: (r) => r.address || "-" },
    { header: "العميل", render: (r) => getUserDisplayName(r.user) },
    { header: "المتاح", render: (r) => <Badge variant="primary">{r.available ?? 0}</Badge> },
    {
      header: "الصورة",
      render: (r) =>
        r.image || r.file ? (
          <button
            type="button"
            onClick={() =>
              setPreviewImage(resolveMediaUrl((r.image || r.file)!, ENV.API_BASE_URL))
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary/10 text-primary hover:bg-primary hover:text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>عرض الصورة</span>
          </button>
        ) : (
          "-"
        ),
    },
    {
      header: t.common.actions,
      render: (row) => (
        <div className="flex items-center gap-1.5">
          {isActiveLike && (
            <Link
              href={`/dashboard/privateinvitations/${row.id}`}
              className="p-2 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white transition-colors"
              title={t.common.view}
            >
              <Eye className="w-4 h-4" />
            </Link>
          )}
          {canModify && isActiveLike && (
            <Link
              href={`/dashboard/privateinvitations/edit/${row.id}`}
              className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-600 hover:bg-amber-500 hover:text-white transition-colors"
              title={t.common.edit}
            >
              <Edit2 className="w-4 h-4" />
            </Link>
          )}
          {canModify && activeTab === "deleted" && (
            <button
              type="button"
              disabled={restoreMutation.isPending}
              onClick={() => setRestoreTarget(row)}
              className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              title="استرجاع"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          {canModify && (
            <button
              type="button"
              onClick={() => setDeleteTarget(row)}
              className="p-2 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-500 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
              title={t.common.delete}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const tabs: Array<{ id: PrivateEventTab; label: string }> = [
    { id: "now", label: "المناسبات" },
    { id: "support", label: "أحداث الدعم" },
    { id: "deleted", label: "المناسبات المحذوفة" },
  ];

  return (
    <div className="space-y-5">
      <CrudHeader
        title="الدعوات الخاصة"
        icon={<Sparkles className="w-6 h-6" />}
        totalCount={query.data?.meta?.total ?? rows.length}
        search={search}
        onSearchChange={setSearch}
        onRefresh={() => void query.refetch()}
        addLink={canModify ? "/dashboard/privateinvitations/add" : undefined}
        addText="إضافة دعوة خاصة"
        selectedCount={canModify ? selectedIds.length : 0}
        onBulkDelete={canModify ? () => setBulkDeleteOpen(true) : undefined}
      />

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              setSelectedIds([]);
              setPage(1);
            }}
            className={cn(
              "px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer",
              activeTab === tab.id
                ? "bg-primary text-white shadow-sm"
                : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-primary/40"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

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
          selectable={canModify}
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          onBulkDelete={canModify ? () => setBulkDeleteOpen(true) : undefined}
        />
      )}

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        itemName={deleteTarget?.title}
        isDeleting={deleteMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />

      <DeleteModal
        isOpen={bulkDeleteOpen}
        message={`هل تريد حذف ${selectedIds.length} دعوات خاصة محددة؟`}
        isDeleting={bulkDeleteMutation.isPending}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={() => bulkDeleteMutation.mutate(selectedIds)}
      />

      <DeleteModal
        isOpen={Boolean(restoreTarget)}
        title="استرجاع الدعوة"
        message="هل تريد استرجاع هذه الدعوة؟"
        isDeleting={restoreMutation.isPending}
        onClose={() => setRestoreTarget(null)}
        onConfirm={() => {
          if (restoreTarget) restoreMutation.mutate(restoreTarget.id);
        }}
      />

      <Modal
        isOpen={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
        title="معاينة صورة الدعوة"
        maxWidthClass="max-w-3xl"
      >
        {previewImage && (
          <img
            src={previewImage}
            alt="Private invitation"
            className="w-full max-h-[75vh] object-contain rounded-xl"
          />
        )}
      </Modal>
    </div>
  );
}
