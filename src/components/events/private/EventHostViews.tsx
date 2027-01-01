"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  BarChart3,
  Edit2,
  FileSpreadsheet,
  Info,
  Mic,
  Plus,
  Save,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks/usePagination";
import {
  CUSTOM_EVENTS_KEYS,
  customEventsService,
  type EventHostItem,
  type HostCustomUser,
} from "@/services/customEvents.service";
import { parseApiError } from "@/utils/apiError";
import { Button } from "@/components/ui/Button";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input, Select } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Modal } from "@/components/ui/Modal";
import { SavingOverlay } from "@/components/ui/SavingOverlay";
import { mobileCodeOptions } from "@/lib/mobileCodeOptions";

const hostsBase = (eventId: string) => `/dashboard/privateinvitations/${eventId}/event_host`;

/* ───────────────────────── List (HostCustomEvent.jsx) ───────────────────────── */

export const EventHostsView: React.FC<{ eventId: string }> = ({ eventId }) => {
  const queryClient = useQueryClient();
  const { page, setPage, search, setSearch } = usePagination(1);
  const debounced = useDebounce(search, 350);
  const [deleteTarget, setDeleteTarget] = useState<EventHostItem | null>(null);
  const [addForHost, setAddForHost] = useState<EventHostItem | null>(null);
  const [reportForHost, setReportForHost] = useState<EventHostItem | null>(null);
  const [reportSearch, setReportSearch] = useState("");
  const [importingFor, setImportingFor] = useState<number | null>(null);
  const [guest, setGuest] = useState({ name: "", mobile: "", users_count: "", suit_num: "" });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importHostRef = useRef<number | null>(null);

  const query = useQuery({
    queryKey: CUSTOM_EVENTS_KEYS.hosts(eventId, page, debounced),
    queryFn: () => customEventsService.getEventHosts(eventId, page, debounced),
  });
  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: ["private-events", "hosts", eventId] });

  const reportQuery = useQuery({
    queryKey: ["private-events", "host-users", eventId, reportForHost?.id],
    queryFn: () => customEventsService.getHostCustomUsers(eventId, reportForHost!.id),
    enabled: Boolean(reportForHost),
  });

  const deleteMutation = useMutation({
    mutationFn: (userId: number) => customEventsService.deleteEventHost(userId),
    onSuccess: () => {
      toast.success("تم الحذف بنجاح");
      setDeleteTarget(null);
      invalidate();
    },
    onError: (err) => toast.error(parseApiError(err, "حدث خطأ أثناء الحذف").message),
  });

  const addGuestMutation = useMutation({
    mutationFn: () =>
      customEventsService.saveHostEventUser({
        custom_event_id: eventId,
        user_id: addForHost!.id,
        ...guest,
      }),
    onSuccess: () => {
      toast.success("تمت الإضافة بنجاح");
      setAddForHost(null);
      setGuest({ name: "", mobile: "", users_count: "", suit_num: "" });
    },
    onError: (err) => toast.error(parseApiError(err, "حدث خطأ أثناء إضافة المستخدم").message),
  });

  const importMutation = useMutation({
    mutationFn: ({ userId, file }: { userId: number; file: File }) =>
      customEventsService.importHostUsersExcel(eventId, userId, file),
    onMutate: ({ userId }) => setImportingFor(userId),
    onSuccess: () => {
      toast.success("تم استيراد البيانات بنجاح");
      invalidate();
    },
    onError: () => toast.error("حدث خطأ أثناء رفع الملف، تأكد من صيغة Excel الصحيحة"),
    onSettled: () => setImportingFor(null),
  });

  const columns: ColumnDef<EventHostItem>[] = [
    { header: "الاسم", accessorKey: "name" },
    { header: "رقم الهاتف", render: (r) => <span dir="ltr">{`${r.mobile_code || ""} ${r.mobile || ""}`}</span> },
    { header: "البريد الإلكتروني", render: (r) => r.email || "-" },
    { header: "النوع", render: (r) => r.role || "-" },
    { header: "المتاح", render: (r) => r.available ?? 0 },
    { header: "الرصيد", render: (r) => r.balance ?? 0 },
    { header: "تاريخ الإنشاء", render: (r) => r.created_at?.split("T")[0] || "-" },
    {
      header: "الإجراءات",
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" title="إضافة مدعوين" onClick={() => setAddForHost(r)} className="p-2 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white cursor-pointer">
            <UserPlus className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="استيراد Excel"
            disabled={importingFor === r.id}
            onClick={() => {
              importHostRef.current = r.id;
              fileInputRef.current?.click();
            }}
            className="p-2 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white cursor-pointer disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4" />
          </button>
          <Link href={`${hostsBase(eventId)}/${r.id}/info`} title="معلومات" className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-800 hover:text-white">
            <Info className="w-4 h-4" />
          </Link>
          <Link href={`${hostsBase(eventId)}/${r.id}/details`} className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white text-xs font-bold">
            تفاصيل المناسبة
          </Link>
          <button
            type="button"
            title="التقرير"
            onClick={() => {
              setReportSearch("");
              setReportForHost(r);
            }}
            className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white cursor-pointer"
          >
            <BarChart3 className="w-4 h-4" />
          </button>
          <Link
            href={`/dashboard/privateinvitations/${eventId}/congratulationvoice?user_id=${r.id}`}
            title="الرسائل الصوتية"
            className="p-2 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-600 hover:text-white"
          >
            <Mic className="w-4 h-4" />
          </Link>
          <Link href={`${hostsBase(eventId)}/${r.id}/edit`} title="تعديل" className="p-2 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-500 hover:text-white">
            <Edit2 className="w-4 h-4" />
          </Link>
          <button type="button" title="حذف" onClick={() => setDeleteTarget(r)} className="p-2 rounded-lg bg-red-50 text-red-500 hover:bg-red-500 hover:text-white cursor-pointer">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const reportRows = (reportQuery.data ?? []).filter((u) => {
    const term = reportSearch.trim().toLowerCase();
    if (!term) return true;
    return u.name?.toLowerCase().includes(term) || u.mobile?.includes(term);
  });

  const reportColumns: ColumnDef<HostCustomUser>[] = [
    { header: "الاسم", accessorKey: "name" },
    { header: "الموبايل", render: (u) => <span dir="ltr">{u.mobile || "-"}</span> },
    { header: "عدد الأفراد", render: (u) => u.users_count ?? 0 },
    { header: "عدد مرات المسح", render: (u) => u.scan_count ?? 0 },
    { header: "التاريخ", render: (u) => u.created_at?.split("T")[0] || "-" },
    { header: "حالة الـ QR", render: (u) => (u.send_qr === 1 ? "تم الإرسال" : "لم يرسل") },
    { header: "تم المسح", render: (u) => u.scan || "no" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="max-w-sm w-full">
          <Input placeholder="بحث..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Link
          href={`${hostsBase(eventId)}/add`}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-bold"
        >
          <Plus className="w-4 h-4" />
          إضافة صاحب مناسبة
        </Link>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          const userId = importHostRef.current;
          if (file && userId) importMutation.mutate({ userId, file });
          e.target.value = "";
        }}
      />

      {query.isError ? (
        <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <DataTable
          data={query.data?.data ?? []}
          columns={columns}
          meta={query.data?.meta}
          onPageChange={setPage}
          isLoading={query.isLoading}
          keyExtractor={(r) => r.id}
        />
      )}

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        itemName={deleteTarget?.name}
        isDeleting={deleteMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />

      <Modal isOpen={Boolean(addForHost)} onClose={() => setAddForHost(null)} title={`إضافة مدعو — ${addForHost?.name ?? ""}`} maxWidthClass="max-w-md">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            addGuestMutation.mutate();
          }}
        >
          <Input label="الاسم" required value={guest.name} onChange={(e) => setGuest({ ...guest, name: e.target.value })} />
          <Input label="رقم الجوال" required value={guest.mobile} onChange={(e) => setGuest({ ...guest, mobile: e.target.value })} />
          <Input label="عدد الأفراد" type="number" value={guest.users_count} onChange={(e) => setGuest({ ...guest, users_count: e.target.value })} />
          <Input label="رقم الجناح" value={guest.suit_num} onChange={(e) => setGuest({ ...guest, suit_num: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAddForHost(null)}>إلغاء</Button>
            <Button type="submit" disabled={addGuestMutation.isPending}>إضافة</Button>
          </div>
          <SavingOverlay isOpen={addGuestMutation.isPending} />
        </form>
      </Modal>

      <Modal isOpen={Boolean(reportForHost)} onClose={() => setReportForHost(null)} title={`تقرير — ${reportForHost?.name ?? ""}`} maxWidthClass="max-w-4xl">
        <div className="space-y-3">
          <Input placeholder="بحث بالاسم أو الجوال..." value={reportSearch} onChange={(e) => setReportSearch(e.target.value)} />
          {reportQuery.isError ? (
            <p className="text-sm text-red-500">فشل في جلب بيانات المستخدم المخصصة</p>
          ) : (
            <DataTable data={reportRows} columns={reportColumns} isLoading={reportQuery.isLoading} keyExtractor={(u) => u.id} />
          )}
        </div>
      </Modal>
    </div>
  );
};

/* ───────────────────────── Add (AddEventHost.jsx) ───────────────────────── */

export const AddEventHostView: React.FC<{ eventId: string }> = ({ eventId }) => {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", mobile_code: "", mobile: "", custom_invetaion: "", password: "" });
  const codesQuery = useQuery({
    queryKey: ["mobile-codes"],
    queryFn: customEventsService.getMobileCodes,
  });

  const mutation = useMutation({
    mutationFn: () => customEventsService.createEventHost({ ...form, custom_event_id: Number(eventId) }),
    onSuccess: () => {
      toast.success("تمت الإضافة بنجاح");
      router.push(hostsBase(eventId));
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const validate = (): string | null => {
    if (form.name.trim().length < 3) return "الاسم يجب أن يكون 3 أحرف على الأقل";
    if (!/^\+\d{1,8}$/.test(form.mobile_code)) return "كود الهاتف غير صالح";
    if (!/^[0-9]{7,20}$/.test(form.mobile)) return "رقم الهاتف غير صحيح";
    if (Number(form.custom_invetaion) < 0 || form.custom_invetaion === "") return "القيمة يجب أن تكون أكبر من أو تساوي 0";
    if (form.password.length < 4) return "كلمة المرور قصيرة جدًا";
    return null;
  };

  return (
    <form
      className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const error = validate();
        if (error) return void toast.error(error);
        mutation.mutate();
      }}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input label="الاسم" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Select
          label="كود الهاتف"
          required
          placeholder="اختر الكود"
          value={form.mobile_code}
          onChange={(e) => setForm({ ...form, mobile_code: e.target.value })}
          options={mobileCodeOptions(codesQuery.data, (names, code) => `${names} - ${code}`)}
        />
        <Input label="رقم الهاتف" type="number" required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
        <Input label="عدد الدعوات" type="number" required value={form.custom_invetaion} onChange={(e) => setForm({ ...form, custom_invetaion: e.target.value })} />
        <Input label="كلمة المرور" type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => router.push(hostsBase(eventId))}>إلغاء</Button>
        <Button type="submit" disabled={mutation.isPending} leftIcon={<Save className="w-4 h-4" />}>حفظ</Button>
      </div>
      <SavingOverlay isOpen={mutation.isPending} />
    </form>
  );
};

/* ───────────────────────── Edit password (EditEventHost.jsx) ───────────────────────── */

export const EditEventHostView: React.FC<{ eventId: string; userId: string }> = ({ eventId, userId }) => {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const mutation = useMutation({
    mutationFn: () => customEventsService.updateEventHostPassword(userId, password),
    onSuccess: () => {
      toast.success("تم التحديث بنجاح");
      router.push(hostsBase(eventId));
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  return (
    <form
      className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 space-y-4 max-w-md"
      onSubmit={(e) => {
        e.preventDefault();
        if (!password) return void toast.error("برجاء إدخال كلمة المرور");
        mutation.mutate();
      }}
    >
      <Input label="كلمة المرور الجديدة" type="password" placeholder="أدخل كلمة المرور" value={password} onChange={(e) => setPassword(e.target.value)} />
      <div className="flex justify-end">
        <Button type="submit" disabled={mutation.isPending} leftIcon={<Save className="w-4 h-4" />}>حفظ</Button>
      </div>
      <SavingOverlay isOpen={mutation.isPending} />
    </form>
  );
};

/* ───────────────────────── Info (InfoEventHost.jsx) ───────────────────────── */

const HOST_LABELS: Record<string, string> = {
  name: "الاسم",
  email: "البريد الإلكتروني",
  mobile: "رقم الهاتف",
  mobile_code: "كود الهاتف",
  role: "النوع",
  balance: "الرصيد",
  available: "المتاح",
  custom_invetaion: "عدد الدعوات",
  is_paid: "حالة الدفع",
  payment_type: "طريقة الدفع",
  status: "الحالة",
  created_at: "تاريخ الإنشاء",
};

const formatHostValue = (key: string, value: unknown): string => {
  if (value === null || value === undefined || value === "") return "-";
  if (key === "role") return value === "user" ? "صاحب حساب" : String(value);
  if (key === "is_paid") return value === "paid" ? "مدفوع" : String(value);
  if (key === "payment_type") return value === "cash" ? "كاش" : String(value);
  if (key === "status") return value === 1 || value === "1" ? "نشط" : "غير نشط";
  if (key === "created_at") return String(value).split("T")[0] ?? "-";
  return String(value);
};

export const EventHostInfoView: React.FC<{ userId: string }> = ({ userId }) => {
  const query = useQuery({
    queryKey: CUSTOM_EVENTS_KEYS.host(userId),
    queryFn: () => customEventsService.getEventHost(userId),
  });
  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />;
  const host = query.data;
  if (!host) return <p className="text-sm text-slate-400">لا توجد بيانات</p>;

  const entries = Object.entries(host).filter(
    ([, v]) => v === null || ["string", "number", "boolean"].includes(typeof v)
  );
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {entries.map(([key, value]) => (
        <div key={key} className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
          <p className="text-xs text-slate-500">{HOST_LABELS[key] ?? key}</p>
          <p className="font-bold text-sm break-all">{formatHostValue(key, value)}</p>
        </div>
      ))}
    </div>
  );
};
