"use client";

import React from "react";
import Link from "next/link";
import { FileSpreadsheet, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { Button } from "@/components/ui/Button";

interface CrudHeaderProps {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  totalCount?: number;
  search?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  onRefresh?: () => void;
  addLink?: string;
  addText?: string;
  onAddClick?: () => void;
  onExportExcel?: () => void;
  selectedCount?: number;
  onBulkDelete?: () => void;
  extraActions?: React.ReactNode;
}

export const CrudHeader: React.FC<CrudHeaderProps> = ({
  title,
  subtitle,
  icon,
  totalCount,
  search,
  onSearchChange,
  searchPlaceholder,
  onRefresh,
  addLink,
  addText,
  onAddClick,
  onExportExcel,
  selectedCount = 0,
  onBulkDelete,
  extraActions,
}) => {
  const { dir, t } = useLocale();

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 mb-1 text-primary">
            {icon}
            <h1 className="text-xl font-bold text-slate-800 dark:text-white">{title}</h1>
          </div>
          {subtitle && (
            <p className="text-xs text-slate-400 dark:text-slate-400 mb-0.5">{subtitle}</p>
          )}
          {totalCount !== undefined && (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t.common.total}: <span className="font-semibold">{totalCount}</span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedCount > 0 && onBulkDelete && (
            <Button
              variant="danger"
              size="md"
              onClick={onBulkDelete}
              leftIcon={<Trash2 className="w-4 h-4" />}
            >
              {t.common.delete} ({selectedCount})
            </Button>
          )}

          {extraActions}

          {onExportExcel && (
            <Button
              variant="outline"
              size="md"
              onClick={onExportExcel}
              leftIcon={<FileSpreadsheet className="w-4 h-4 text-emerald-600" />}
            >
              {t.common.exportExcel}
            </Button>
          )}

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              title={t.common.refresh}
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}

          {addLink && (
            <Link
              href={addLink}
              className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm shadow-sm hover:shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>{addText || t.common.add}</span>
            </Link>
          )}

          {!addLink && onAddClick && (
            <Button onClick={onAddClick} leftIcon={<Plus className="w-4 h-4" />}>
              {addText || t.common.add}
            </Button>
          )}
        </div>
      </div>

      {onSearchChange && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-4">
          <div className="relative">
            <Search
              className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none ${
                dir === "rtl" ? "right-3.5" : "left-3.5"
              }`}
            />
            <input
              type="search"
              value={search || ""}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder || t.common.searchPlaceholder}
              className={`w-full py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 ring-primary focus:border-transparent transition-all ${
                dir === "rtl" ? "pr-10 pl-4" : "pl-10 pr-4"
              }`}
            />
          </div>
        </div>
      )}
    </div>
  );
};
