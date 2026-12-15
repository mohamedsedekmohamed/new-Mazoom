"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Camera, Edit2, Plus, QrCode, Trash2, Upload, Users } from "lucide-react";
import { ENV } from "@/constants/env";
import { useLocale } from "@/context/LocaleContext";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks/usePagination";
import { GUESTS_KEYS, guestsService, type VisitorInputRow } from "@/services/guests.service";
import type { EventUserItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { exportToExcel } from "@/utils/excelExport";
import { cn, resolveMediaUrl } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { CrudHeader } from "@/components/ui/CrudHeader";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SavingOverlay } from "@/components/ui/SavingOverlay";

interface GuestsVisitorsTabProps {
  eventId: string;
  isCustom?: boolean;
}

type GuestsSubTab = "visitors" | "event_users";

const EMPTY_VISITOR: VisitorInputRow = {
  name: "",
  mobile: "",
  users_count: "1",
  suit_num: "0",
};

export const GuestsVisitorsTab: React.FC<GuestsVisitorsTabProps> = ({
  eventId,
  isCustom = false,
}) => {
  const queryClient = useQueryClient();
  const { locale } = useLocale();
  const { page, setPage, search, setSearch } = usePagination(1);
  const debouncedSearch = useDebounce(search, 350);

  const [subTab, setSubTab] = useState<GuestsSubTab>("visitors");
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);
  const [deleteTarget, setDeleteTarget] = useState<EventUserItem | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [visitorRows, setVisitorRows] = useState<VisitorInputRow[]>([{ ...EMPTY_VISITOR }]);
  const [isImporting, setIsImporting] = useState(false);

  const [editTarget, setEditTarget] = useState<EventUserItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editMobile, setEditMobile] = useState("");
  const [editCount, setEditCount] = useState("1");

  const [memoriesModal, setMemoriesModal] = useState<{
    name: string;
    images: Array<{ id: number; image?: string | null; file?: string | null }>;
  } | null>(null);
  const [qrPreview, setQrPreview] = useState<string | null>(null);
  const [scanTimesModal, setScanTimesModal] = useState<EventUserItem | null>(null);

  const usersQuery = useQuery({
    queryKey:
      subTab === "visitors"
        ? GUESTS_KEYS.visitors(eventId, page, debouncedSearch, isCustom)
        : GUESTS_KEYS.eventUsers(eventId, page, debouncedSearch, isCustom),
    queryFn: () =>
      subTab === "visitors"
        ? guestsService.getEventVisitors(eventId, page, debouncedSearch, isCustom)
        : guestsService.getEventUsers(eventId, page, debouncedSearch, isCustom),
  });

  const addMutation = useMutation({
    mutationFn: (rows: VisitorInputRow[]) =>
      guestsService.addEventVisitors(eventId, rows, isCustom),
    onSuccess: () => {
      toast.success("تم إضافة المدعوين بنجاح");
      setAddModalOpen(false);
      setVisitorRows([{ ...EMPTY_VISITOR }]);
      void queryClient.invalidateQueries({ queryKey: ["guests"] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editTarget) return;
      if (isCustom) {
        // Legacy Privateinvitations/Event/Vistore/EditVistor.jsx contract
        await guestsService.updateCustomEventUser(eventId, {
          id: editTarget.id,
          name: editName.trim(),
          mobile: editMobile.trim(),
          users_count: editCount,
          suit_num: editTarget.suit_num ?? "",
        });
        return;
      }
      const fd = new FormData();
      fd.append("old_event_users[0][id]", String(editTarget.id));
      fd.append("old_event_users[0][name]", editName.trim());
      fd.append("old_event_users[0][mobile]", editMobile.trim());
      fd.append("old_event_users[0][users_count]", editCount);
      await guestsService.updateEventUser(fd);
    },
    onSuccess: () => {
      toast.success("تم تحديث بيانات المدعو بنجاح");
      setEditTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["guests"] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const deleteSingleMutation = useMutation({
    mutationFn: (id: number) => guestsService.deleteEventUser(id, isCustom),
    onSuccess: () => {
      toast.success("تم حذف المدعو بنجاح");
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["guests"] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const deleteBulkMutation = useMutation({
    mutationFn: (ids: Array<string | number>) =>
      guestsService.deleteSelectedEventUsers(ids, eventId, isCustom),
    onSuccess: () => {
      toast.success("تم حذف المدعوين المختارين بنجاح");
      setBulkDeleteOpen(false);
      setSelectedIds([]);
      void queryClient.invalidateQueries({ queryKey: ["guests"] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsImporting(true);
      await guestsService.importVisitorsExcel(eventId, file, isCustom);
      toast.success("تم استيراد بيانات المدعوين من Excel بنجاح");
      void queryClient.invalidateQueries({ queryKey: ["guests"] });
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setIsImporting(false);
      e.target.value = "";
    }
  };

  const handleOpenMemories = async (row: EventUserItem) => {
    try {
      const images = await guestsService.getEventUserMemories(row.id);
      setMemoriesModal({ name: row.name, images });
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  const rows = usersQuery.data?.data ?? [];

  const columns: ColumnDef<EventUserItem>[] = [
    { header: "الاسم", accessorKey: "name" },
    { header: "رقم الجوال", accessorKey: "mobile" },
    {
      header: subTab === "event_users" ? "الدخول (مسجل/حاضر/متبقي)" : "عدد الأشخاص",
      render: (r) => {
        const reg = Number(r.users_count ?? 1);
        if (subTab === "event_users") {
          const entered = Number(r.scan_count ?? 0);
          return (
            <span className="text-xs font-semibold">
              {reg} / <span className="text-emerald-600">{entered}</span> /{" "}
              <span className="text-slate-400">{Math.max(0, reg - entered)}</span>
            </span>
          );
        }
        return reg;
      },
    },
    { header: "المقعد", render: (r) => r.suit_num || "-" },
    {
      header: "الحضور",
      render: (r) =>
        subTab === "visitors" ? (
          <StatusBadge
            status={r.scan === "yes"}
            trueLabel={locale === "ar" ? "تم الحضور" : "Attended"}
            falseLabel={locale === "ar" ? "لم يتم الحضور" : "Not Attended"}
          />
        ) : (
          <button
            type="button"
            onClick={() => setScanTimesModal(r)}
            className="text-xs font-semibold text-primary underline cursor-pointer"
          >
            عرض الحضور ({r.scan_count ?? 0})
          </button>
        ),
    },
    {
      header: "إجراءات",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          {r.qr && (
            <button
              type="button"
              onClick={() => setQrPreview(resolveMediaUrl(r.qr!, ENV.API_BASE_URL))}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-primary hover:text-white transition-colors cursor-pointer"
              title="عرض QR"
            >
              <QrCode className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleOpenMemories(r)}
            className="p-2 rounded-lg bg-sky-50 dark:bg-sky-900/20 text-sky-600 hover:bg-sky-600 hover:text-white transition-colors cursor-pointer"
            title="ذكريات المدعو"
          >
            <Camera className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setEditTarget(r);
              setEditName(r.name || "");
              setEditMobile(r.mobile || "");
              setEditCount(String(r.users_count ?? 1));
            }}
            className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-600 hover:bg-amber-500 hover:text-white transition-colors cursor-pointer"
            title="تعديل"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(r)}
            className="p-2 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-500 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
            title="حذف"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const handleSaveVisitors = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validRows = visitorRows.filter((r) => r.name.trim() && r.mobile.trim());
    if (validRows.length === 0) {
      toast.error("أدخل الاسم ورقم الجوال لكل مدعو");
      return;
    }
    addMutation.mutate(validRows);
  };

  return (
    <div className="space-y-5">
      <CrudHeader
        title="قائمة المدعوين والزوار"
        icon={<Users className="w-5 h-5" />}
        totalCount={usersQuery.data?.meta?.total ?? rows.length}
        search={search}
        onSearchChange={setSearch}
        onRefresh={() => void usersQuery.refetch()}
        onAddClick={() => setAddModalOpen(true)}
        addText="إضافة زوار"
        selectedCount={selectedIds.length}
        onBulkDelete={() => setBulkDeleteOpen(true)}
        extraActions={
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-200 cursor-pointer transition-colors">
            <Upload className="w-4 h-4" />
            <span>{isImporting ? "جاري الاستيراد..." : "استيراد Excel"}</span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="sr-only"
              disabled={isImporting}
              onChange={(e) => void handleImportExcel(e)}
            />
          </label>
        }
        onExportExcel={
          rows.length > 0
            ? () =>
                exportToExcel({
                  data: rows,
                  fileName: `event-${eventId}-${subTab}`,
                  columns: [
                    { header: "الاسم", accessor: (r) => r.name },
                    { header: "الجوال", accessor: (r) => r.mobile },
                    { header: "العدد", accessor: (r) => r.users_count ?? 1 },
                  ],
                })
            : undefined
        }
      />

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "visitors", label: locale === "ar" ? "الزوار (event-visitors)" : "Visitors" },
            { id: "event_users", label: locale === "ar" ? "دخول المناسبة (event-users)" : "Event Entry" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setSubTab(tab.id);
              setSelectedIds([]);
              setPage(1);
            }}
            className={cn(
              "px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer",
              subTab === tab.id
                ? "bg-primary text-white shadow-sm"
                : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-primary/40"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {usersQuery.isError ? (
        <ErrorFallback error={usersQuery.error} onRetry={() => void usersQuery.refetch()} />
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          meta={usersQuery.data?.meta}
          onPageChange={setPage}
          isLoading={usersQuery.isLoading}
          keyExtractor={(r) => r.id}
          selectable
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          onBulkDelete={() => setBulkDeleteOpen(true)}
        />
      )}

      {/* Add Multiple Visitors Modal */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="إضافة مدعوين للمناسبة"
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSaveVisitors} className="space-y-4">
          {visitorRows.map((row, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700"
            >
              <Input
                label="الاسم"
                value={row.name}
                onChange={(e) => {
                  const next = [...visitorRows];
                  next[idx] = { ...row, name: e.target.value };
                  setVisitorRows(next);
                }}
                required
              />
              <Input
                label="الجوال"
                value={row.mobile}
                onChange={(e) => {
                  const next = [...visitorRows];
                  next[idx] = { ...row, mobile: e.target.value };
                  setVisitorRows(next);
                }}
                required
              />
              <Input
                label="عدد المرافقين"
                type="number"
                min={1}
                value={row.users_count}
                onChange={(e) => {
                  const next = [...visitorRows];
                  next[idx] = { ...row, users_count: e.target.value };
                  setVisitorRows(next);
                }}
              />
              <div className="flex items-end gap-2">
                <Input
                  label="رقم المقعد"
                  value={row.suit_num}
                  onChange={(e) => {
                    const next = [...visitorRows];
                    next[idx] = { ...row, suit_num: e.target.value };
                    setVisitorRows(next);
                  }}
                />
                {visitorRows.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setVisitorRows((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="p-2.5 rounded-xl bg-red-50 text-red-500 hover:bg-red-500 hover:text-white cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setVisitorRows((prev) => [...prev, { ...EMPTY_VISITOR }])}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              إضافة صف آخر
            </Button>

            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setAddModalOpen(false)}>
                إلغاء
              </Button>
              <SavingOverlay isOpen={addMutation.isPending} />
              <Button type="submit" disabled={addMutation.isPending}>
                حفظ الزوار
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Edit Visitor Modal */}
      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`تعديل بيانات: ${editTarget?.name ?? ""}`}
        maxWidthClass="max-w-lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate();
          }}
          className="space-y-4"
        >
          <Input label="الاسم" value={editName} onChange={(e) => setEditName(e.target.value)} required />
          <Input label="رقم الجوال" value={editMobile} onChange={(e) => setEditMobile(e.target.value)} required />
          <Input
            label="عدد الأشخاص"
            type="number"
            min={1}
            value={editCount}
            onChange={(e) => setEditCount(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditTarget(null)}>
              إلغاء
            </Button>
            <SavingOverlay isOpen={updateMutation.isPending} />
            <Button type="submit" disabled={updateMutation.isPending}>
              تحديث البيانات
            </Button>
          </div>
        </form>
      </Modal>

      {/* Guest Memories Modal */}
      <Modal
        isOpen={Boolean(memoriesModal)}
        onClose={() => setMemoriesModal(null)}
        title={`ذكريات: ${memoriesModal?.name ?? ""}`}
        maxWidthClass="max-w-3xl"
      >
        {memoriesModal && memoriesModal.images.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[65vh] overflow-y-auto">
            {memoriesModal.images.map((m, i) => {
              const url = resolveMediaUrl(m.image || m.file, ENV.API_BASE_URL);
              return (
                <img
                  key={m.id ?? i}
                  src={url}
                  alt="Guest memory"
                  className="w-full h-44 object-cover rounded-xl border"
                />
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-slate-400 text-center py-6">لا توجد صور مرفوعة لهذا المدعو</p>
        )}
      </Modal>

      {/* Scan Times Modal */}
      <Modal
        isOpen={Boolean(scanTimesModal)}
        onClose={() => setScanTimesModal(null)}
        title={`سجل دخول: ${scanTimesModal?.name ?? ""}`}
        maxWidthClass="max-w-md"
      >
        {scanTimesModal?.scan_at && scanTimesModal.scan_at.length > 0 ? (
          <ul className="space-y-2 text-xs">
            {scanTimesModal.scan_at.map((dt, idx) => (
              <li
                key={idx}
                className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/50 font-mono"
              >
                {new Date(dt).toLocaleString("en-EG")}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-400 text-center py-6">لم يتم تسجيل دخول بالماسح بعد</p>
        )}
      </Modal>

      {/* QR Lightbox */}
      <Modal
        isOpen={Boolean(qrPreview)}
        onClose={() => setQrPreview(null)}
        title="QR Code المدعو"
        maxWidthClass="max-w-md"
      >
        {qrPreview && (
          <img
            src={qrPreview}
            alt="Guest QR"
            className="w-full max-h-[65vh] object-contain rounded-xl"
          />
        )}
      </Modal>

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        itemName={deleteTarget?.name}
        isDeleting={deleteSingleMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteSingleMutation.mutate(deleteTarget.id);
        }}
      />

      <DeleteModal
        isOpen={bulkDeleteOpen}
        message={`هل تريد حذف ${selectedIds.length} مدعوين محددين؟`}
        isDeleting={deleteBulkMutation.isPending}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={() => deleteBulkMutation.mutate(selectedIds)}
      />
    </div>
  );
};
