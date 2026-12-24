"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Edit2, Eye, Image as ImageIcon, Trash2 } from "lucide-react";
import { ENV } from "@/constants/env";
import { useLocale } from "@/context/LocaleContext";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks/usePagination";
import type { PaginatedMeta, PaginatedResponse, UserRole } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { exportToExcel, type ExcelColumn } from "@/utils/excelExport";
import { matchesSearchText, resolveMediaUrl } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { CrudHeader } from "@/components/ui/CrudHeader";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { DetailsModal, type DetailItem } from "@/components/ui/DetailsModal";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { SavingOverlay } from "@/components/ui/SavingOverlay";

export interface CrudFieldConfig {
  name: string;
  label: string;
  type: "text" | "email" | "password" | "number" | "date" | "textarea" | "select" | "file";
  required?: boolean;
  options?: Array<{ label: string; value: string }>;
  placeholder?: string;
}

export interface CrudResourceService<T extends { id: number }> {
  /** filters: the page's own filters (see the `filters` prop), passed as given */
  list: (page: number, search: string, filters?: Record<string, string>) => Promise<PaginatedResponse<T>>;
  create?: (payload: FormData | Record<string, unknown>) => Promise<T>;
  update?: (id: number, payload: FormData | Record<string, unknown>) => Promise<T>;
  destroy?: (id: number) => Promise<void>;
  multiDelete?: (ids: Array<string | number>) => Promise<void>;
}

interface GenericCrudViewProps<T extends { id: number }> {
  resourceKey: string;
  title: string;
  icon: React.ReactNode;
  allowedRoles: UserRole[];
  service: CrudResourceService<T>;
  columns: ColumnDef<T>[];
  fields?: CrudFieldConfig[];
  useFormData?: boolean;
  addHref?: string;
  addText?: string;
  editHref?: (row: T) => string;
  getDetails?: (row: T) => DetailItem[];
  getItemLabel?: (row: T) => string;
  previewImageAccessor?: (row: T) => string | null | undefined;
  excelColumns?: ExcelColumn<T>[];
  extraRowActions?: (row: T, refetch: () => void) => React.ReactNode;
  headerExtraActions?: React.ReactNode;
  /** Extra filters the page shows itself (e.g. country, dates): sent to service.list; a change goes back to page 1 */
  filters?: Record<string, string>;
  /** Shown under the header (title, search, filters) and above the table, e.g. a summary of the filtered rows */
  beforeTable?: React.ReactNode;
}

export function GenericCrudView<T extends { id: number }>({
  resourceKey,
  title,
  icon,
  allowedRoles,
  service,
  columns,
  fields = [],
  useFormData = false,
  addHref,
  addText,
  editHref,
  getDetails,
  getItemLabel = (row) => `#${row.id}`,
  previewImageAccessor,
  excelColumns,
  extraRowActions,
  headerExtraActions,
  filters,
  beforeTable,
}: GenericCrudViewProps<T>) {
  const queryClient = useQueryClient();
  const { t } = useLocale();
  const { page, setPage, search, setSearch } = usePagination(1);
  const debouncedSearch = useDebounce(search, 350);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<T | null>(null);
  const [formState, setFormState] = useState<Record<string, string>>({});
  const [fileState, setFileState] = useState<Record<string, File | null>>({});
  const [deleteTarget, setDeleteTarget] = useState<T | null>(null);
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [detailsTarget, setDetailsTarget] = useState<T | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [clientPageSize, setClientPageSize] = useState(10);

  // New filters show other rows: back to page 1, and drop the selection so bulk delete can't hit rows no longer shown
  const filtersKey = JSON.stringify(filters ?? {});
  const [prevFiltersKey, setPrevFiltersKey] = useState(filtersKey);
  if (filtersKey !== prevFiltersKey) {
    setPrevFiltersKey(filtersKey);
    setPage(1);
    setSelectedIds([]);
  }

  const listQuery = useQuery({
    queryKey: filters ? ["crud", resourceKey, page, debouncedSearch, filters] : ["crud", resourceKey, page, debouncedSearch],
    queryFn: () => service.list(page, debouncedSearch, filters),
    placeholderData: (prev) => prev,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      let payload: FormData | Record<string, unknown>;
      if (useFormData) {
        const fd = new FormData();
        for (const [k, v] of Object.entries(formState)) {
          if (v !== "") fd.append(k, v);
        }
        for (const [k, f] of Object.entries(fileState)) {
          if (f) fd.append(k, f);
        }
        payload = fd;
      } else {
        payload = { ...formState };
      }

      if (editingRow && service.update) {
        return service.update(editingRow.id, payload);
      }
      if (service.create) {
        return service.create(payload);
      }
      throw new Error("Operation not supported");
    },
    onSuccess: () => {
      toast.success(t.common.savedSuccess);
      setModalOpen(false);
      setEditingRow(null);
      setFormState({});
      setFileState({});
      void queryClient.invalidateQueries({ queryKey: ["crud", resourceKey] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      if (!service.destroy) throw new Error("Delete not supported");
      await service.destroy(id);
    },
    onSuccess: (_d, deletedId) => {
      toast.success(t.common.deletedSuccess);
      setDeleteTarget(null);
      setSelectedIds((prev) => prev.filter((item) => String(item) !== String(deletedId)));
      void queryClient.invalidateQueries({ queryKey: ["crud", resourceKey] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: Array<string | number>) => {
      if (!service.multiDelete) throw new Error("Bulk delete not supported");
      await service.multiDelete(ids);
    },
    onSuccess: () => {
      toast.success(t.common.deletedSuccess);
      setBulkDeleteOpen(false);
      setSelectedIds([]);
      void queryClient.invalidateQueries({ queryKey: ["crud", resourceKey] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const openCreateModal = () => {
    setEditingRow(null);
    const initial: Record<string, string> = {};
    for (const f of fields) {
      initial[f.name] = "";
    }
    setFormState(initial);
    setFileState({});
    setModalOpen(true);
  };

  const openEditModal = (row: T) => {
    setEditingRow(row);
    const record = row as unknown as Record<string, unknown>;
    const initial: Record<string, string> = {};
    for (const f of fields) {
      if (f.type === "password" || f.type === "file") {
        initial[f.name] = "";
      } else {
        const val = record[f.name];
        initial[f.name] = val !== undefined && val !== null ? String(val) : "";
      }
    }
    setFormState(initial);
    setFileState({});
    setModalOpen(true);
  };

  const isServerPaginated = listQuery.data?.isServerPaginated !== false;

  const { rows, effectiveMeta } = useMemo(() => {
    const rawRows = listQuery.data?.data ?? [];
    if (isServerPaginated) {
      return { rows: rawRows, effectiveMeta: listQuery.data?.meta };
    }

    const filtered = search.trim()
      ? rawRows.filter((row) =>
          Object.values(row as Record<string, unknown>).some((val) => {
            if (val === null || val === undefined) return false;
            if (typeof val === "object") return matchesSearchText(JSON.stringify(val), search);
            return matchesSearchText(String(val), search);
          })
        )
      : rawRows;

    const total = filtered.length;
    const lastPage = Math.max(1, Math.ceil(total / clientPageSize));
    const safePage = Math.min(page, lastPage);
    const start = (safePage - 1) * clientPageSize;
    const sliced = filtered.slice(start, start + clientPageSize);

    const clientMeta: PaginatedMeta = {
      current_page: safePage,
      last_page: lastPage,
      per_page: clientPageSize,
      total,
    };

    return { rows: sliced, effectiveMeta: clientMeta };
  }, [listQuery.data, isServerPaginated, search, page, clientPageSize]);

  const allColumns: ColumnDef<T>[] = [
    ...columns,
    ...(previewImageAccessor || getDetails || editHref || service.update || service.destroy || extraRowActions
      ? [
          {
            header: t.common.actions,
            render: (row: T) => (
              <div className="flex items-center gap-1.5 flex-wrap action-btn-group">
                {extraRowActions &&
                  extraRowActions(row, () => {
                    void listQuery.refetch();
                  })}
                {previewImageAccessor && previewImageAccessor(row) && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewImageUrl(
                        resolveMediaUrl(previewImageAccessor(row)!, ENV.API_BASE_URL)
                      )
                    }
                    className="p-2 rounded-lg bg-sky-50 dark:bg-sky-900/20 text-sky-600 hover:bg-sky-600 hover:text-white transition-colors cursor-pointer"
                    title="معاينة الصورة"
                  >
                    <ImageIcon className="w-4 h-4" />
                  </button>
                )}
                {getDetails && (
                  <button
                    type="button"
                    onClick={() => setDetailsTarget(row)}
                    className="p-2 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white transition-colors cursor-pointer"
                    title={t.common.view}
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                )}
                {editHref ? (
                  <Link
                    href={editHref(row)}
                    className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-600 hover:bg-amber-500 hover:text-white transition-colors"
                    title={t.common.edit}
                  >
                    <Edit2 className="w-4 h-4" />
                  </Link>
                ) : (
                  service.update &&
                  fields.length > 0 && (
                    <button
                      type="button"
                      onClick={() => openEditModal(row)}
                      className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-600 hover:bg-amber-500 hover:text-white transition-colors cursor-pointer"
                      title={t.common.edit}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  )
                )}
                {service.destroy && (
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
        ]
      : []),
  ];

  return (
    <RoleGuard allowedRoles={allowedRoles}>
      <div className="w-full space-y-5">
        <CrudHeader
          title={title}
          icon={icon}
          totalCount={effectiveMeta?.total ?? rows.length}
          search={search}
          onSearchChange={setSearch}
          onRefresh={() => void listQuery.refetch()}
          addLink={addHref}
          addText={addText}
          onAddClick={
            !addHref && service.create && fields.length > 0 ? openCreateModal : undefined
          }
          selectedCount={service.multiDelete ? selectedIds.length : 0}
          onBulkDelete={service.multiDelete ? () => setBulkDeleteOpen(true) : undefined}
          extraActions={headerExtraActions}
          onExportExcel={
            excelColumns && rows.length > 0
              ? () =>
                  exportToExcel({
                    data: rows,
                    columns: excelColumns,
                    fileName: resourceKey,
                  })
              : undefined
          }
        />

        {beforeTable}

        {listQuery.isError ? (
          <ErrorFallback
            error={listQuery.error}
            onRetry={() => void listQuery.refetch()}
          />
        ) : (
          <DataTable
            data={rows}
            columns={allColumns}
            meta={effectiveMeta}
            onPageChange={setPage}
            pageSize={!isServerPaginated ? clientPageSize : undefined}
            onPageSizeChange={
              !isServerPaginated
                ? (size) => {
                    setClientPageSize(size);
                    setPage(1);
                  }
                : undefined
            }
            isLoading={listQuery.isLoading}
            keyExtractor={(r) => r.id}
            selectable={Boolean(service.multiDelete)}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            onBulkDelete={service.multiDelete ? () => setBulkDeleteOpen(true) : undefined}
          />
        )}

        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editingRow ? `${t.common.edit} - ${title}` : `${t.common.add} - ${title}`}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate();
            }}
            className="space-y-4"
          >
            {fields.map((field) => {
              if (field.type === "textarea") {
                return (
                  <Textarea
                    key={field.name}
                    label={field.label}
                    value={formState[field.name] ?? ""}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, [field.name]: e.target.value }))
                    }
                    required={field.required}
                  />
                );
              }
              if (field.type === "select") {
                return (
                  <Select
                    key={field.name}
                    label={field.label}
                    value={formState[field.name] ?? ""}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, [field.name]: e.target.value }))
                    }
                    options={field.options ?? []}
                    placeholder={field.placeholder || "اختر..."}
                    required={field.required}
                  />
                );
              }
              if (field.type === "file") {
                return (
                  <div key={field.name} className="space-y-1.5">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
                      {field.label}
                    </label>
                    <input
                      type="file"
                      onChange={(e) =>
                        setFileState((p) => ({
                          ...p,
                          [field.name]: e.target.files?.[0] ?? null,
                        }))
                      }
                      className="w-full text-xs text-slate-600 dark:text-slate-300"
                    />
                  </div>
                );
              }

              return (
                <Input
                  key={field.name}
                  type={field.type}
                  label={field.label}
                  value={formState[field.name] ?? ""}
                  onChange={(e) =>
                    setFormState((p) => ({ ...p, [field.name]: e.target.value }))
                  }
                  required={editingRow && field.type === "password" ? false : field.required}
                  placeholder={field.placeholder}
                />
              );
            })}

            <div className="flex justify-end gap-2 pt-3">
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {t.common.save}
              </Button>
            </div>
            <SavingOverlay isOpen={saveMutation.isPending} />
          </form>
        </Modal>

        <DeleteModal
          isOpen={Boolean(deleteTarget)}
          itemName={deleteTarget ? getItemLabel(deleteTarget) : ""}
          isDeleting={deleteMutation.isPending}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => {
            if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
          }}
        />

        {getDetails && detailsTarget && (
          <DetailsModal
            isOpen={Boolean(detailsTarget)}
            onClose={() => setDetailsTarget(null)}
            title={getItemLabel(detailsTarget)}
            details={getDetails(detailsTarget)}
          />
        )}

        <DeleteModal
          isOpen={bulkDeleteOpen}
          message={`هل تريد حذف ${selectedIds.length} عناصر محددة؟`}
          isDeleting={bulkDeleteMutation.isPending}
          onClose={() => setBulkDeleteOpen(false)}
          onConfirm={() => bulkDeleteMutation.mutate(selectedIds)}
        />

        <Modal
          isOpen={Boolean(previewImageUrl)}
          onClose={() => setPreviewImageUrl(null)}
          title="معاينة الصورة"
          maxWidthClass="max-w-3xl"
        >
          {previewImageUrl && (
            <img
              src={previewImageUrl}
              alt="Preview"
              className="w-full max-h-[75vh] object-contain rounded-xl"
            />
          )}
        </Modal>
      </div>
    </RoleGuard>
  );
}
