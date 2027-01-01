"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ChevronLeft, ChevronRight, Save, Search, UserRound, X } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import { ADMIN_KEYS, adminService } from "@/services/admin.service";
import type { ReservationItem, ReservationOrder, ReservationUserOption } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { cn } from "@/utils/helpers";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { BackHeader } from "@/components/ui/BackHeader";
import { Button } from "@/components/ui/Button";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

const BACK = "/dashboard/reservation";
const ORDER_TYPES: Record<string, string> = { package: "باقة" };

type Field = "user" | "order_id" | "employee_price" | "office_name" | "office_rate";
type Errors = Partial<Record<Field, string>>;

/** What the form needs to know about the person and order chosen */
interface Values {
  user: ReservationUserOption | null;
  orderId: number | null;
  employeePrice: string;
  officeName: string;
  officeRate: string;
}

const fromItem = (item?: ReservationItem): Values => ({
  user: item?.user ?? (item?.user_id ? { id: item.user_id, name: `#${item.user_id}`, mobile: item.mobile } : null),
  orderId: item?.order_id ?? null,
  employeePrice: item?.employee_price != null ? String(Number(item.employee_price)) : "",
  officeName: item?.office_name ?? "",
  officeRate: item?.office_rate != null ? String(item.office_rate) : "",
});

/** Rules of the backend's validation, checked before sending */
export function validateReservation(v: Values): Errors {
  const e: Errors = {};
  if (!v.user) e.user = "اختر العميل";
  if (!v.orderId) e.order_id = "اختر الطلب";
  if (v.employeePrice.trim() === "") e.employee_price = "أدخل سعر الموظف";
  else if (!Number.isFinite(Number(v.employeePrice))) e.employee_price = "أدخل رقماً";
  if (v.officeName.trim() && !v.officeRate.trim()) e.office_rate = "نسبة المكتب مطلوبة عند كتابة اسم المكتب";
  return e;
}

const SectionTitle: React.FC<{ step: number; children: React.ReactNode }> = ({ step, children }) => (
  <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-white">
    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs text-primary">{step}</span>
    {children}
  </h2>
);

/** Step 1: search the customers (GET /admin/reservation/lists?search&page) and pick one */
const CustomerPicker: React.FC<{ onPick: (u: ReservationUserOption) => void }> = ({ onPick }) => {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search.trim(), 350);
  const query = useQuery({
    queryKey: ADMIN_KEYS.reservationLists(debounced, page),
    queryFn: () => adminService.reservations.lists(debounced, page),
    placeholderData: (prev) => prev,
  });
  const users = query.data?.users.data ?? [];
  const meta = query.data?.users.meta;

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          aria-label="ابحث عن العميل بالاسم أو الجوال"
          placeholder="ابحث بالاسم أو الجوال..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="w-full h-11 ps-10 pe-4 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 ring-primary"
        />
      </div>
      {query.isError ? (
        <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />
      ) : query.isLoading ? (
        <p className="text-sm text-slate-400 py-2">جاري التحميل...</p>
      ) : users.length === 0 ? (
        <p className="text-sm text-slate-400 py-2">لا يوجد عملاء بهذا البحث</p>
      ) : (
        <ul className={cn("divide-y divide-slate-100 dark:divide-slate-700 rounded-xl border border-slate-100 dark:border-slate-700", query.isFetching && "opacity-60")}>
          {users.map((u) => (
            <li key={u.id}>
              <button
                type="button"
                onClick={() => onPick(u)}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-start text-sm hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span className="font-semibold text-slate-800 dark:text-slate-100">{u.name}</span>
                {u.mobile && <span className="text-xs text-slate-400 tabular-nums" dir="ltr">{u.mobile}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-500">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer disabled:cursor-default">
            <ChevronRight className="h-4 w-4" /> السابق
          </button>
          <span className="tabular-nums">
            صفحة {meta.current_page} من {meta.last_page}
          </span>
          <button type="button" disabled={page >= meta.last_page} onClick={() => setPage((p) => p + 1)} className="inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer disabled:cursor-default">
            التالي <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};

/** Step 2: the chosen customer's orders (GET /admin/reservation/user-orders?user_id) */
const OrderPicker: React.FC<{ userId: number; value: number | null; onChange: (id: number) => void }> = ({ userId, value, onChange }) => {
  const query = useQuery({
    queryKey: ADMIN_KEYS.reservationOrders(userId),
    queryFn: () => adminService.reservations.userOrders(userId),
  });
  if (query.isLoading) return <p className="text-sm text-slate-400 py-2">جاري تحميل الطلبات...</p>;
  if (query.isError) return <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />;
  const fetched = query.data ?? [];
  // The saved order may not come back in the customer's list: keep showing it so the current choice stays visible
  const orders: ReservationOrder[] = value && !fetched.some((o) => o.id === value) ? [{ id: value }, ...fetched] : fetched;
  if (orders.length === 0) return <p className="text-sm text-slate-500 py-2">لا توجد طلبات لهذا العميل</p>;

  const day = (o: ReservationOrder) => o.operation_date || o.order_date?.slice(0, 10) || "";
  return (
    <div role="radiogroup" aria-label="طلبات العميل" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {orders.map((o) => (
        <label
          key={o.id}
          className={cn(
            "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-colors",
            value === o.id
              ? "border-primary bg-primary/5"
              : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
          )}
        >
          <input type="radio" name="order_id" value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} className="accent-[var(--color-primary)]" />
          <span className="flex-1">
            <span className="block font-bold text-slate-800 dark:text-slate-100">طلب #{o.id}</span>
            <span className="block text-xs text-slate-500 tabular-nums">
              {[day(o), o.type ? ORDER_TYPES[o.type] || o.type : ""].filter(Boolean).join(" · ")}
            </span>
          </span>
          {o.total != null && <span className="font-bold tabular-nums text-slate-800 dark:text-slate-100">{o.total}</span>}
        </label>
      ))}
    </div>
  );
};

function ReservationForm({ item }: { item?: ReservationItem }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [values, setValues] = useState<Values>(() => fromItem(item));
  const [errors, setErrors] = useState<Errors>({});
  const set = <K extends keyof Values>(k: K, v: Values[K]) => setValues((prev) => ({ ...prev, [k]: v }));

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        order_id: values.orderId!,
        employee_price: Number(values.employeePrice),
        office_name: values.officeName.trim() || null,
        office_rate: values.officeName.trim() ? values.officeRate.trim() : null,
      };
      return item ? adminService.reservations.update(item.id, payload) : adminService.reservations.create(payload);
    },
    onSuccess: (res) => {
      toast.success(res.success || "تم حفظ الحجز بنجاح");
      void queryClient.invalidateQueries({ queryKey: ["crud", "reservations"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "reservation-report"] });
      router.push(BACK);
    },
    onError: (err) => {
      const parsed = parseApiError(err);
      setErrors((prev) => ({ ...prev, ...(parsed.fieldErrors as Errors) }));
      toast.error(parsed.message);
    },
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const found = validateReservation(values);
        setErrors(found);
        if (Object.keys(found).length === 0) mutation.mutate();
      }}
      className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 shadow-sm space-y-7"
    >
      <section className="space-y-3">
        <SectionTitle step={1}>العميل</SectionTitle>
        {values.user ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3">
            <span className="flex items-center gap-2 text-sm">
              <UserRound className="h-4 w-4 text-primary" />
              <span className="font-bold text-slate-800 dark:text-slate-100">{values.user.name}</span>
              {values.user.mobile && <span className="text-xs text-slate-500 tabular-nums" dir="ltr">{values.user.mobile}</span>}
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              leftIcon={<X className="h-4 w-4" />}
              onClick={() => setValues((prev) => ({ ...prev, user: null, orderId: null }))}
            >
              تغيير
            </Button>
          </div>
        ) : (
          <CustomerPicker
            onPick={(u) => {
              setValues((prev) => ({ ...prev, user: u, orderId: null }));
              setErrors((prev) => ({ ...prev, user: undefined }));
            }}
          />
        )}
        {errors.user && <p className="text-xs text-red-500 font-medium">{errors.user}</p>}
      </section>

      <section className="space-y-3">
        <SectionTitle step={2}>الطلب</SectionTitle>
        {values.user ? (
          <OrderPicker
            userId={values.user.id}
            value={values.orderId}
            onChange={(id) => {
              set("orderId", id);
              setErrors((prev) => ({ ...prev, order_id: undefined }));
            }}
          />
        ) : (
          <p className="text-sm text-slate-400">اختر العميل أولاً لعرض طلباته.</p>
        )}
        {errors.order_id && <p className="text-xs text-red-500 font-medium">{errors.order_id}</p>}
        <p className="text-xs text-slate-400">
          بيانات المناسبة والجوال وسعر الباقة واسم موظف الدخول والدولة تُحسب تلقائياً من الطلب.
        </p>
      </section>

      <section className="space-y-3">
        <SectionTitle step={3}>الموظف والمكتب</SectionTitle>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            id="employee_price"
            label="سعر الموظف"
            type="number"
            inputMode="decimal"
            step="0.01"
            required
            value={values.employeePrice}
            onChange={(e) => set("employeePrice", e.target.value)}
            error={errors.employee_price}
          />
          <Input
            id="office_name"
            label="اسم المكتب"
            value={values.officeName}
            onChange={(e) => set("officeName", e.target.value)}
            error={errors.office_name}
            helperText="اختياري"
          />
          <Input
            id="office_rate"
            label="نسبة المكتب"
            value={values.officeRate}
            onChange={(e) => set("officeRate", e.target.value)}
            disabled={!values.officeName.trim()}
            required={Boolean(values.officeName.trim())}
            error={errors.office_rate}
            helperText={values.officeName.trim() ? undefined : "اكتب اسم المكتب أولاً"}
          />
        </div>
      </section>

      {item && (
        <section aria-label="بيانات الحجز الحالية" className="rounded-xl bg-slate-50 dark:bg-slate-900/40 p-4 text-sm">
          <p className="mb-2 text-xs font-bold text-slate-500">البيانات الحالية (تُحدَّث من الطلب عند الحفظ)</p>
          <dl className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-2">
            {[
              ["المناسبة", item.event_name],
              ["التاريخ", item.event_date],
              ["العنوان", item.event_address],
              ["عدد الدعوات", item.events_count],
              ["سعر الباقة", item.package_price],
              ["موظف الدخول", item.employee_name],
              ["الدولة", item.country_name || item.country?.name],
              ["الجوال", item.mobile],
            ].map(([label, value]) => (
              <div key={String(label)}>
                <dt className="text-xs text-slate-400">{label}</dt>
                <dd className="font-semibold text-slate-700 dark:text-slate-200 break-words">{value ?? "-"}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <div className="flex justify-end gap-2 border-t border-slate-100 dark:border-slate-700 pt-5">
        <Link href={BACK}>
          <Button type="button" variant="ghost">
            إلغاء
          </Button>
        </Link>
        <Button type="submit" isLoading={mutation.isPending} leftIcon={<Save className="h-4 w-4" />}>
          حفظ
        </Button>
      </div>
    </form>
  );
}

/** Add (no id) or edit a reservation. Admin only, like the reservation APIs. */
export const ReservationFormView: React.FC<{ id?: string }> = ({ id }) => {
  const query = useQuery({
    queryKey: ["admin", "reservation", id],
    queryFn: () => adminService.reservations.getForEdit(id!),
    enabled: Boolean(id),
  });

  return (
    <RoleGuard allowedRoles={["admin", "employee"]}>
      <div className="w-full max-w-4xl mx-auto space-y-6">
        <BackHeader title={id ? "تعديل بيانات الحجز" : "إضافة حجز جديد"} backHref={BACK} />
        {!id ? (
          <ReservationForm />
        ) : query.isLoading ? (
          <LoadingSpinner text="جاري تحميل الحجز..." />
        ) : query.isError ? (
          <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <ReservationForm key={query.data?.updated_at ?? id} item={query.data} />
        )}
      </div>
    </RoleGuard>
  );
};
