"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Gift, Save } from "lucide-react";
import { ADMIN_KEYS, adminService } from "@/services/admin.service";
import type { PointSettings } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { formatChatTime } from "@/utils/helpers";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { Button } from "@/components/ui/Button";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

type FieldName = "make_account" | "new_user";
type Values = Record<FieldName, string>;

const FIELDS: Array<{ name: FieldName; label: string; helper: string }> = [
  { name: "make_account", label: "نقاط إنشاء حساب", helper: "عدد النقاط التي يحصل عليها المستخدم عند إنشاء حسابه." },
  { name: "new_user", label: "نقاط مستخدم جديد", helper: "عدد النقاط التي تُمنح عند تسجيل مستخدم جديد." },
];

const toValues = (item: PointSettings | null): Values => ({
  make_account: item?.make_account != null ? String(item.make_account) : "",
  new_user: item?.new_user != null ? String(item.new_user) : "",
});

/** Whole number, 0 or more */
const fieldError = (value: string) => (/^\d+$/.test(value.trim()) ? undefined : "أدخل عدداً صحيحاً (0 أو أكثر)");

function PointsForm({ item }: { item: PointSettings | null }) {
  const queryClient = useQueryClient();
  const saved = toValues(item);
  const [values, setValues] = useState<Values>(saved);
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});

  const errors = { make_account: fieldError(values.make_account), new_user: fieldError(values.new_user) };
  const invalid = Boolean(errors.make_account || errors.new_user);
  // "07" and "7" are the same number, so typing a leading zero doesn't count as a change
  const sameAsSaved = (name: FieldName) => {
    const v = values[name].trim();
    return v === saved[name] || (!fieldError(v) && saved[name] !== "" && Number(v) === Number(saved[name]));
  };
  const changed = FIELDS.some(({ name }) => !sameAsSaved(name));

  const mutation = useMutation({
    mutationFn: () =>
      adminService.pointSettings.save({
        make_account: Number(values.make_account.trim()),
        new_user: Number(values.new_user.trim()),
      }),
    onSuccess: (savedItem) => {
      toast.success("تم حفظ إعدادات النقاط");
      if (savedItem) queryClient.setQueryData(ADMIN_KEYS.pointSettings, savedItem);
      else void queryClient.invalidateQueries({ queryKey: ADMIN_KEYS.pointSettings });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const updatedAt = formatChatTime(item?.updated_at);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTouched({ make_account: true, new_user: true });
        if (!invalid && changed) mutation.mutate();
      }}
      className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 shadow-sm space-y-6"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {FIELDS.map(({ name, label, helper }) => (
          <Input
            key={name}
            name={name}
            label={label}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            required
            value={values[name]}
            onChange={(e) => setValues((v) => ({ ...v, [name]: e.target.value }))}
            onBlur={() => setTouched((t) => ({ ...t, [name]: true }))}
            error={touched[name] ? errors[name] : undefined}
            helperText={helper}
            placeholder="0"
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-700 pt-5">
        <p className="text-xs text-slate-400">
          {item ? (updatedAt ? `آخر تحديث: ${updatedAt}` : "") : "لم تُحفظ إعدادات النقاط بعد."}
        </p>
        <Button type="submit" isLoading={mutation.isPending} disabled={!changed || invalid} leftIcon={<Save className="w-4 h-4" />}>
          حفظ
        </Button>
      </div>
    </form>
  );
}

export default function PointSettingsPage() {
  const query = useQuery({
    queryKey: ADMIN_KEYS.pointSettings,
    queryFn: () => adminService.pointSettings.get(),
  });

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <div className="w-full max-w-2xl mx-auto space-y-6">
        <div>
          <div className="flex items-center gap-2.5 text-primary">
            <Gift className="w-6 h-6" />
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">النقاط</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">النقاط التي تُضاف للمستخدمين تلقائياً.</p>
        </div>

        {query.isLoading ? (
          <LoadingSpinner text="جاري تحميل إعدادات النقاط..." />
        ) : query.isError ? (
          <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          // A new server copy (after saving) starts the form from it
          <PointsForm key={query.data?.updated_at ?? "new"} item={query.data ?? null} />
        )}
      </div>
    </RoleGuard>
  );
}
