"use client";

import React from "react";
import { Upload, X } from "lucide-react";
import { ENV } from "@/constants/env";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { formatFileSize, resolveMediaUrl } from "@/utils/helpers";

interface FileUploadFieldProps {
  label: string;
  accept: string;
  file: File | null;
  existingUrl?: string | null;
  onChange: (file: File | null) => void;
  maxSizeMB?: number;
  error?: string;
  previewType?: "image" | "video" | "pdf";
}

export const FileUploadField: React.FC<FileUploadFieldProps> = ({
  label,
  accept,
  file,
  existingUrl,
  onChange,
  maxSizeMB = 25,
  error,
  previewType = "image",
}) => {
  const objectUrl = useObjectUrl(file);
  const displayUrl = objectUrl || (existingUrl ? resolveMediaUrl(existingUrl, ENV.API_BASE_URL) : "");

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    if (!selected) return;
    if (selected.size > maxSizeMB * 1024 * 1024) {
      e.target.value = "";
      return;
    }
    onChange(selected);
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
        {label}
      </label>

      <label className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 hover:border-primary/60 transition-colors cursor-pointer">
        <Upload className="w-6 h-6 text-primary" />
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
          {file ? `${file.name} (${formatFileSize(file.size)})` : `اختر ملفاً (الحد الأقصى ${maxSizeMB}MB)`}
        </span>
        <input type="file" accept={accept} onChange={handleFileInput} className="hidden" />
      </label>

      {displayUrl && (
        <div className="relative rounded-xl border border-slate-200 dark:border-slate-700 p-2 bg-white dark:bg-slate-900">
          {file && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="absolute top-3 left-3 z-10 p-1 rounded-full bg-red-500 text-white hover:bg-red-600 cursor-pointer"
              title="إزالة الملف"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          {previewType === "image" && (
            <img
              src={displayUrl}
              alt={label}
              className="max-h-48 w-full object-contain rounded-lg"
            />
          )}
          {previewType === "video" && (
            <video src={displayUrl} controls className="max-h-48 w-full rounded-lg" />
          )}
          {previewType === "pdf" && (
            <a
              href={displayUrl}
              target="_blank"
              rel="noreferrer"
              className="block text-center py-3 text-xs font-bold text-primary underline"
            >
              معاينة ملف PDF
            </a>
          )}
        </div>
      )}

      {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
    </div>
  );
};
