"use client";

import React, { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import type { LocalizedString, PaginatedMeta } from "@/types";
import { cn, renderLocalized } from "@/utils/helpers";
import { CopyableText, cleanCopyValue, copyKindForHeader, nodeText } from "@/components/ui/CopyButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { TableSkeleton } from "@/components/ui/Skeleton";

export interface ColumnDef<T> {
  header: string;
  accessorKey?: string;
  render?: (row: T, index: number, globalIndex: number) => React.ReactNode;
  className?: string;
  /**
   * Copy icon beside the cell's text. Name and phone columns (recognised by their header) get it by themselves;
   * `false` turns it off, `true` adds it to any other column, a function picks the exact value to copy.
   */
  copyable?: boolean | ((row: T) => string | null | undefined);
}

export interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  meta?: PaginatedMeta;
  onPageChange?: (page: number) => void;
  pageSize?: number;
  onPageSizeChange?: (size: number) => void;
  isLoading?: boolean;
  emptyIcon?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  keyExtractor: (row: T) => string | number;
  selectable?: boolean;
  selectedIds?: Array<string | number>;
  onSelectionChange?: (ids: Array<string | number>) => void;
  onBulkDelete?: () => void;
  /** Replaces "تم تحديد N عنصر" when the selection is more than the checked rows (e.g. every guest of the event) */
  selectionLabel?: string;
  /** Built-in "#" column numbered across pages ((page - 1) × page size + row). On by default. */
  showRowNumbers?: boolean;
}

/** Laravel sometimes sends pagination numbers as strings; keep only real positive numbers. */
function toPositiveInt(value: unknown): number | undefined {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined;
}

function isLocalizedRecord(value: unknown): value is LocalizedString {
  return typeof value === "object" && value !== null && ("ar" in value || "en" in value);
}

function resolveDotPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, segment) => {
    if (acc && typeof acc === "object" && segment in acc) {
      return (acc as Record<string, unknown>)[segment];
    }
    return undefined;
  }, obj);
}

export function DataTable<T>({
  data,
  columns,
  meta,
  onPageChange,
  pageSize,
  onPageSizeChange,
  isLoading = false,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  keyExtractor,
  selectable = false,
  selectedIds = [],
  onSelectionChange,
  onBulkDelete,
  selectionLabel,
  showRowNumbers = true,
}: DataTableProps<T>) {
  // The row number is built in, so drop any page-defined "#" column to avoid showing it twice.
  const visibleColumns = showRowNumbers ? columns.filter((col) => col.header !== "#") : columns;
  const { locale, dir, t } = useLocale();
  const [sortOrder, setSortOrder] = useState<"asc" | "desc" | null>(null);
  const [popupText, setPopupText] = useState<string | null>(null);
  const [goToInput, setGoToInput] = useState("");

  const displayData = useMemo(() => {
    if (!sortOrder) return data;
    const copy = [...data];
    copy.sort((a, b) => {
      const ka = String(keyExtractor(a));
      const kb = String(keyExtractor(b));
      const na = Number(ka);
      const nb = Number(kb);
      if (!Number.isNaN(na) && !Number.isNaN(nb)) {
        return sortOrder === "asc" ? na - nb : nb - na;
      }
      return sortOrder === "asc" ? ka.localeCompare(kb) : kb.localeCompare(ka);
    });
    return copy;
  }, [data, sortOrder, keyExtractor]);

  if (isLoading && data.length === 0) {
    return (
      <TableSkeleton
        rows={6}
        cols={visibleColumns.length + (selectable ? 1 : 0) + (showRowNumbers ? 1 : 0)}
      />
    );
  }

  const selectedSet = new Set(selectedIds.map(String));
  const allRowIds = displayData.map(keyExtractor);
  const selectedOnPageCount = allRowIds.filter((id) => selectedSet.has(String(id))).length;
  const allSelected =
    selectable && allRowIds.length > 0 && selectedOnPageCount === allRowIds.length;
  const someSelected =
    selectable && selectedOnPageCount > 0 && selectedOnPageCount < allRowIds.length;

  const handleToggleAll = () => {
    if (!onSelectionChange) return;
    const pageKeys = new Set(allRowIds.map(String));
    if (allSelected) {
      onSelectionChange(selectedIds.filter((id) => !pageKeys.has(String(id))));
    } else {
      const mapByKey = new Map<string, string | number>();
      selectedIds.forEach((id) => mapByKey.set(String(id), id));
      allRowIds.forEach((id) => mapByKey.set(String(id), id));
      onSelectionChange(Array.from(mapByKey.values()));
    }
  };

  const handleToggleRow = (rowId: string | number) => {
    if (!onSelectionChange) return;
    const targetKey = String(rowId);
    if (selectedSet.has(targetKey)) {
      onSelectionChange(selectedIds.filter((item) => String(item) !== targetKey));
    } else {
      onSelectionChange([...selectedIds, rowId]);
    }
  };

  const currentPage = toPositiveInt(meta?.current_page) ?? 1;
  const lastPage = Math.max(1, toPositiveInt(meta?.last_page) ?? 1);
  // Page size used for numbering: the API's per_page, else the selected page size, else this page's row count
  // (only safe on page 1, where the offset is 0 anyway).
  const perPage = toPositiveInt(meta?.per_page) ?? toPositiveInt(pageSize) ?? Math.max(1, displayData.length);
  const totalItems = toPositiveInt(meta?.total) ?? (meta?.total === 0 ? 0 : displayData.length);
  const startEntry = totalItems === 0 ? 0 : (currentPage - 1) * perPage + 1;
  const endEntry = Math.min(currentPage * perPage, totalItems);

  const pageNumbers = Array.from({ length: lastPage }, (_, i) => i + 1)
    .filter((p) => p === 1 || p === lastPage || Math.abs(p - currentPage) <= 1)
    .reduce<Array<number | "dots">>((acc, p, idx, arr) => {
      const prev = arr[idx - 1];
      if (idx > 0 && prev !== undefined && p - prev > 1) {
        acc.push("dots");
      }
      acc.push(p);
      return acc;
    }, []);

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col">
      {selectable && selectedIds.length > 0 && onSelectionChange && (
        <div className="px-5 py-2.5 bg-primary/10 border-b border-primary/20 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-primary animate-fade-in">
          <span>{selectionLabel ?? `تم تحديد ${selectedIds.length} عنصر`}</span>
          <div className="flex items-center gap-2">
            {onBulkDelete && (
              <button
                type="button"
                onClick={onBulkDelete}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-red-600 text-white hover:bg-red-700 cursor-pointer transition-all duration-200 hover:scale-105 active:scale-95"
              >
                <span>حذف المحدد ({selectedIds.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectionChange([])}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-white cursor-pointer transition-all duration-200 hover:scale-105 active:scale-95"
            >
              <X className="w-3.5 h-3.5" />
              <span>إلغاء التحديد</span>
            </button>
          </div>
        </div>
      )}

      {displayData.length === 0 ? (
        <EmptyState
          icon={emptyIcon}
          title={emptyTitle || t.common.noData}
          description={emptyDescription}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-700">
              <tr>
                {selectable && (
                  <th
                    className="px-4 py-3.5 w-12 text-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      ref={(el) => {
                        if (el) el.indeterminate = someSelected;
                      }}
                      checked={allSelected}
                      onChange={handleToggleAll}
                      className="w-4 h-4 rounded border-slate-300 dark:border-slate-500 accent-[var(--color-primary)] cursor-pointer align-middle"
                      aria-label="Select all rows"
                    />
                  </th>
                )}
                {showRowNumbers && (
                  <th
                    className={cn(
                      "px-5 py-3.5 w-16 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase whitespace-nowrap",
                      dir === "rtl" ? "text-right" : "text-left"
                    )}
                  >
                    <div className="inline-flex items-center gap-1.5">
                      <span>#</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSortOrder((prev) =>
                            prev === "asc" ? "desc" : prev === "desc" ? null : "asc"
                          )
                        }
                        className={cn(
                          "p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-all duration-200 hover:scale-110 active:scale-90",
                          sortOrder && "text-primary"
                        )}
                        title="ترتيب"
                      >
                        {sortOrder === "desc" ? (
                          <ArrowDown className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUp className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </th>
                )}
                {visibleColumns.map((col, idx) => (
                  <th
                    key={`${col.header}-${idx}`}
                    className={cn(
                      "px-5 py-3.5 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase whitespace-nowrap",
                      dir === "rtl" ? "text-right" : "text-left",
                      col.className
                    )}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
              {displayData.map((row, rowIndex) => {
                const rowId = keyExtractor(row);
                const globalIndex = (currentPage - 1) * perPage + rowIndex + 1;
                const isChecked = selectedSet.has(String(rowId));

                return (
                  <tr
                    key={`${String(rowId)}-${rowIndex}`}
                    className={cn(
                      "hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-all duration-200",
                      "animate-row-in",
                      isChecked && "bg-primary/5"
                    )}
                    style={{ animationDelay: `${rowIndex * 40}ms` }}
                  >
                    {selectable && (
                      <td
                        className="px-4 py-4 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleRow(rowId)}
                          className="w-4 h-4 rounded border-slate-300 dark:border-slate-500 accent-[var(--color-primary)] cursor-pointer align-middle transition-transform duration-150 hover:scale-110"
                          aria-label={`Select row ${String(rowId)}`}
                        />
                      </td>
                    )}
                    {showRowNumbers && (
                      <td
                        className={cn(
                          "px-5 py-4 font-semibold text-slate-500 dark:text-slate-400 tabular-nums",
                          dir === "rtl" ? "text-right" : "text-left"
                        )}
                      >
                        {globalIndex}
                      </td>
                    )}
                    {visibleColumns.map((col, colIdx) => {
                      let cellContent: React.ReactNode = null;
                      const copyKind = copyKindForHeader(col.header);

                      if (col.render) {
                        cellContent = col.render(row, rowIndex, globalIndex);
                      } else if (col.accessorKey) {
                        const raw = resolveDotPath(row, col.accessorKey);
                        if (isLocalizedRecord(raw)) {
                          cellContent = renderLocalized(raw, locale);
                        } else if (raw !== null && raw !== undefined && String(raw) !== "") {
                          const text = String(raw);
                          if (text.length > 48) {
                            cellContent = (
                              <button
                                type="button"
                                onClick={() => setPopupText(text)}
                                className="max-w-[220px] truncate block text-right hover:text-primary underline decoration-dotted cursor-pointer transition-colors duration-150"
                                title={text}
                              >
                                {text}
                              </button>
                            );
                          } else {
                            cellContent = text;
                          }
                        } else {
                          cellContent = "-";
                        }
                      }

                      if (col.copyable !== false && (col.copyable || copyKind)) {
                        const copyValue = cleanCopyValue(
                          typeof col.copyable === "function" ? col.copyable(row) : nodeText(cellContent)
                        );
                        if (copyValue) {
                          cellContent = (
                            <CopyableText value={copyValue} kind={copyKind ?? "text"}>
                              {cellContent}
                            </CopyableText>
                          );
                        }
                      }

                      return (
                        <td
                          key={`${col.header}-${colIdx}`}
                          className={cn(
                            "px-5 py-4 text-slate-700 dark:text-slate-200",
                            dir === "rtl" ? "text-right" : "text-left",
                            col.className
                          )}
                        >
                          {cellContent}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {(meta || onPageSizeChange) && displayData.length > 0 && (
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>
              عرض {startEntry} - {endEntry} من {totalItems}
            </span>
            {onPageSizeChange && pageSize && (
              <select
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-xs font-semibold transition-colors duration-150"
              >
                {[10, 20, 30, 50].map((size) => (
                  <option key={size} value={size}>
                    {size} صف
                  </option>
                ))}
              </select>
            )}
          </div>

          {onPageChange && lastPage > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                disabled={currentPage <= 1}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer"
                title={t.common.previous}
              >
                {dir === "rtl" ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <ChevronLeft className="w-4 h-4" />
                )}
              </button>

              {pageNumbers.map((item, i) =>
                item === "dots" ? (
                  <span key={`dots-${i}`} className="px-1.5 text-slate-400 text-xs">
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => onPageChange(item)}
                    className={cn(
                      "min-w-8 h-8 px-2 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer hover:scale-110 active:scale-95",
                      item === currentPage
                        ? "bg-primary text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                    )}
                  >
                    {item}
                  </button>
                )
              )}

              <button
                type="button"
                onClick={() => onPageChange(Math.min(lastPage, currentPage + 1))}
                disabled={currentPage >= lastPage}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer"
                title={t.common.next}
              >
                {dir === "rtl" ? (
                  <ChevronLeft className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const num = parseInt(goToInput, 10);
                  if (!Number.isNaN(num)) {
                    onPageChange(Math.min(lastPage, Math.max(1, num)));
                  }
                  setGoToInput("");
                }}
                className="flex items-center gap-1 ms-2"
              >
                <input
                  type="number"
                  min={1}
                  max={lastPage}
                  value={goToInput}
                  onChange={(e) => setGoToInput(e.target.value)}
                  placeholder={dir === "rtl" ? "صفحة" : "Page"}
                  className="w-14 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-center font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-primary transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  type="submit"
                  className="h-8 px-2.5 rounded-lg bg-primary text-white text-xs font-semibold hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                >
                  {dir === "rtl" ? "انتقال" : "Go"}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={Boolean(popupText)}
        onClose={() => setPopupText(null)}
        title="النص الكامل"
        maxWidthClass="max-w-lg"
      >
        <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
          {popupText}
        </p>
      </Modal>
    </div>
  );
}
