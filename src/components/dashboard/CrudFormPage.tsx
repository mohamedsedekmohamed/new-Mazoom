"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ImagePlus, Save } from "lucide-react";
import { ENV } from "@/constants/env";
import { useLocale } from "@/context/LocaleContext";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import type { UserRole } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { resolveMediaUrl } from "@/utils/helpers";
import { BackHeader } from "@/components/ui/BackHeader";
import { Button } from "@/components/ui/Button";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { SavingOverlay } from "@/components/ui/SavingOverlay";

export interface FormSelectOption {
  label: string;
  value: string;
}

export interface CrudFormField {
  name: string;
  label: string;
  type: "text" | "email" | "password" | "number" | "date" | "time" | "textarea" | "select" | "file";
  required?: boolean;
  editRequired?: boolean;
  placeholder?: string;
  options?: FormSelectOption[];
  loadOptions?: () => Promise<FormSelectOption[]>;
  defaultValue?: string;
  colSpan?: 1 | 2 | 3;
}

interface CrudFormPageProps<TEntity extends { id: number }> {
  resourceKey: string;
  title: string;
  backHref: string;
  allowedRoles: UserRole[];
  fields: CrudFormField[];
  itemId?: string | number;
  useFormData?: boolean;
  fetchById?: (id: string | number) => Promise<TEntity>;
  createItem?: (payload: FormData | Record<string, unknown>) => Promise<unknown>;
  updateItem?: (id: string | number, payload: FormData | Record<string, unknown>) => Promise<unknown>;
  mapInitialValues?: (item: TEntity) => Record<string, string>;
}

function FormInner<TEntity extends { id: number }>({
  resourceKey,
  backHref,
  fields,
  itemId,
  initialEntity,
  useFormData = false,
  createItem,
  updateItem,
  mapInitialValues,
}: {
  resourceKey: string;
  backHref: string;
  fields: CrudFormField[];
  itemId?: string | number;
  initialEntity?: TEntity;
  useFormData?: boolean;
  createItem?: (payload: FormData | Record<string, unknown>) => Promise<unknown>;
  updateItem?: (id: string | number, payload: FormData | Record<string, unknown>) => Promise<unknown>;
  mapInitialValues?: (item: TEntity) => Record<string, string>;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useLocale();
  const isEdit = Boolean(itemId);

  const initialValues = useMemo(() => {
    const out: Record<string, string> = {};
    if (initialEntity && mapInitialValues) {
      return mapInitialValues(initialEntity);
    }
    const record = (initialEntity ?? {}) as Record<string, unknown>;
    for (const field of fields) {
      if (field.type === "password" || field.type === "file") {
        out[field.name] = "";
      } else {
        const raw = record[field.name];
        out[field.name] =
          raw !== undefined && raw !== null ? String(raw) : (field.defaultValue ?? "");
      }
    }
    return out;
  }, [fields, initialEntity, mapInitialValues]);

  const [values, setValues] = useState<Record<string, string>>(initialValues);
  const [files, setFiles] = useState<Record<string, File | null>>({});

  // Load any dynamic select option loaders once
  const asyncFields = useMemo(
    () => fields.filter((f) => typeof f.loadOptions === "function"),
    [fields]
  );

  const dynamicOptionsQuery = useQuery({
    queryKey: ["crud-form-options", resourceKey, asyncFields.map((f) => f.name)],
    queryFn: async () => {
      const entries = await Promise.all(
        asyncFields.map(async (f) => {
          const opts = await f.loadOptions!();
          return [f.name, opts] as const;
        })
      );
      return Object.fromEntries(entries) as Record<string, FormSelectOption[]>;
    },
    enabled: asyncFields.length > 0,
  });

  const firstFile = useMemo(
    () => Object.values(files).find((f): f is File => Boolean(f)) ?? null,
    [files]
  );
  const previewUrl = useObjectUrl(firstFile);

  const saveMutation = useMutation({
    mutationFn: async () => {
      let payload: FormData | Record<string, unknown>;
      if (useFormData) {
        const fd = new FormData();
        for (const [k, v] of Object.entries(values)) {
          if (v !== "") fd.append(k, v);
        }
        for (const [k, f] of Object.entries(files)) {
          if (f) fd.append(k, f);
        }
        payload = fd;
      } else {
        const clean: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(values)) {
          if (isEdit && fields.find((f) => f.name === k)?.type === "password" && v === "") {
            continue;
          }
          clean[k] = v;
        }
        payload = clean;
      }

      if (isEdit && itemId !== undefined && updateItem) {
        return updateItem(itemId, payload);
      }
      if (createItem) {
        return createItem(payload);
      }
      throw new Error("Save operation not configured");
    },
    onSuccess: () => {
      toast.success(t.common.savedSuccess);
      void queryClient.invalidateQueries({ queryKey: ["crud", resourceKey] });
      void queryClient.invalidateQueries({ queryKey: [resourceKey] });
      router.push(backHref);
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    for (const f of fields) {
      const mustFill = isEdit ? (f.editRequired ?? false) : Boolean(f.required);
      if (mustFill) {
        if (f.type === "file") {
          if (!files[f.name] && !(initialEntity as Record<string, unknown> | undefined)?.[f.name]) {
            toast.error(`حقل "${f.label}" مطلوب`);
            return;
          }
        } else if (!(values[f.name] ?? "").trim()) {
          toast.error(`حقل "${f.label}" مطلوب`);
          return;
        }
      }
    }
    saveMutation.mutate();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 md:p-8 shadow-sm space-y-6"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {fields.map((f) => {
          const spanClass =
            f.colSpan === 3
              ? "md:col-span-2 lg:col-span-3"
              : f.colSpan === 2
                ? "md:col-span-2"
                : "";
          const isReq = isEdit ? (f.editRequired ?? false) : Boolean(f.required);

          if (f.type === "textarea") {
            return (
              <div key={f.name} className={spanClass}>
                <Textarea
                  label={f.label}
                  required={isReq}
                  placeholder={f.placeholder}
                  value={values[f.name] ?? ""}
                  onChange={(e) => setValues((prev) => ({ ...prev, [f.name]: e.target.value }))}
                  rows={4}
                />
              </div>
            );
          }

          if (f.type === "select") {
            const opts = f.options ?? dynamicOptionsQuery.data?.[f.name] ?? [];
            return (
              <div key={f.name} className={spanClass}>
                <Select
                  label={f.label}
                  required={isReq}
                  placeholder={f.placeholder || `اختر ${f.label}`}
                  options={opts}
                  value={values[f.name] ?? ""}
                  onChange={(e) => setValues((prev) => ({ ...prev, [f.name]: e.target.value }))}
                />
              </div>
            );
          }

          if (f.type === "file") {
            const existingRaw = (initialEntity as Record<string, unknown> | undefined)?.[f.name];
            const existingUrl =
              typeof existingRaw === "string" && existingRaw
                ? resolveMediaUrl(existingRaw, ENV.API_BASE_URL)
                : "";
            const shownImg = files[f.name] ? previewUrl : existingUrl;

            return (
              <div key={f.name} className={spanClass}>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                  {f.label}
                  {isReq && <span className="text-red-500 mr-1">*</span>}
                </label>
                <div className="flex flex-wrap items-center gap-4">
                  {shownImg && (
                    <img
                      src={shownImg}
                      alt={f.label}
                      className="w-20 h-20 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                    />
                  )}
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-xs font-semibold cursor-pointer hover:border-primary/60 text-slate-600 dark:text-slate-300">
                    <ImagePlus className="w-4 h-4 text-primary" />
                    <span>{files[f.name]?.name || "اختيار ملف"}</span>
                    <input
                      type="file"
                      accept="image/*,application/pdf,video/*"
                      className="sr-only"
                      onChange={(e) =>
                        setFiles((prev) => ({
                          ...prev,
                          [f.name]: e.target.files?.[0] ?? null,
                        }))
                      }
                    />
                  </label>
                </div>
              </div>
            );
          }

          return (
            <div key={f.name} className={spanClass}>
              <Input
                label={f.label}
                type={f.type}
                required={isReq}
                placeholder={f.placeholder}
                value={values[f.name] ?? ""}
                onChange={(e) => setValues((prev) => ({ ...prev, [f.name]: e.target.value }))}
              />
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
        <Link href={backHref}>
          <Button type="button" variant="ghost">
            {t.common.cancel}
          </Button>
        </Link>
        <Button
          type="submit"
          disabled={saveMutation.isPending}
          leftIcon={<Save className="w-4 h-4" />}
        >
          {t.common.save}
        </Button>
      </div>
      <SavingOverlay isOpen={saveMutation.isPending} />
    </form>
  );
}

export function CrudFormPage<TEntity extends { id: number }>({
  resourceKey,
  title,
  backHref,
  allowedRoles,
  fields,
  itemId,
  useFormData = false,
  fetchById,
  createItem,
  updateItem,
  mapInitialValues,
}: CrudFormPageProps<TEntity>) {
  const detailQuery = useQuery({
    queryKey: [resourceKey, "detail", String(itemId ?? "")],
    queryFn: () => fetchById!(itemId!),
    enabled: Boolean(itemId && fetchById),
  });

  return (
    <RoleGuard allowedRoles={allowedRoles}>
      <div className="w-full space-y-6">
        <BackHeader title={title} backHref={backHref} />

        {itemId && detailQuery.isLoading ? (
          <LoadingSpinner text="جاري تحميل البيانات..." />
        ) : itemId && detailQuery.isError ? (
          <ErrorFallback
            error={detailQuery.error}
            onRetry={() => void detailQuery.refetch()}
          />
        ) : (
          <FormInner
            key={detailQuery.data?.id ?? (itemId ? String(itemId) : "new")}
            resourceKey={resourceKey}
            backHref={backHref}
            fields={fields}
            itemId={itemId}
            initialEntity={detailQuery.data}
            useFormData={useFormData}
            createItem={createItem}
            updateItem={updateItem}
            mapInitialValues={mapInitialValues}
          />
        )}
      </div>
    </RoleGuard>
  );
}
