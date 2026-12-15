"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Plus, Trash2 } from "lucide-react";
import { customEventsService } from "@/services/customEvents.service";
import { EVENT_HOSTS_KEYS, eventHostsService, type HostMemberRow } from "@/services/eventHosts.service";
import { parseApiError } from "@/utils/apiError";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { eventHostsHref } from "@/components/events/hosts/EventSubPage";
import { SavingOverlay } from "@/components/ui/SavingOverlay";

const card = "bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 space-y-4";

/** Iconroute/AddEventHostItem.jsx — POST /admin/event_host with event_id */
export const AddEventHostForm: React.FC<{ eventId: string }> = ({ eventId }) => {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", mobile_code: "", mobile: "", custom_invetaion: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const codesQuery = useQuery({ queryKey: ["mobile-codes"], queryFn: customEventsService.getMobileCodes });

  const mutation = useMutation({
    mutationFn: () => eventHostsService.create(eventId, form),
    onSuccess: () => {
      toast.success("تمت الإضافة بنجاح");
      router.push(eventHostsHref(eventId));
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const validate = () => {
    const e: Record<string, string> = {};
    if (form.name.length < 3) e.name = "الاسم يجب أن يكون 3 أحرف على الأقل";
    if (!/^\+\d{1,8}$/.test(form.mobile_code)) e.mobile_code = "كود الهاتف غير صالح";
    if (!/^[0-9]{7,20}$/.test(form.mobile)) e.mobile = "رقم الهاتف غير صحيح";
    if (form.custom_invetaion === "" || Number(form.custom_invetaion) < 0) e.custom_invetaion = "القيمة يجب أن تكون أكبر من أو تساوي 0";
    if (form.password.length < 4) e.password = "كلمة المرور قصيرة جدًا";
    setErrors(e);
    return Object.keys(e).length === 0;
  };
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className={card}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input label="الاسم" value={form.name} onChange={set("name")} error={errors.name} />
        <Select
          label="كود الهاتف"
          value={form.mobile_code}
          onChange={set("mobile_code")}
          placeholder="اختر الكود"
          error={errors.mobile_code}
          options={(codesQuery.data ?? []).map((c) => ({ value: c.code, label: `${c.ar_country_name ?? ""} (${c.code})` }))}
        />
        <Input label="رقم الهاتف" type="number" dir="ltr" value={form.mobile} onChange={set("mobile")} error={errors.mobile} />
        <Input label="عدد الدعوات" type="number" min={0} value={form.custom_invetaion} onChange={set("custom_invetaion")} error={errors.custom_invetaion} />
        <Input label="كلمة المرور" type="password" value={form.password} onChange={set("password")} error={errors.password} />
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => router.push(eventHostsHref(eventId))}>إلغاء</Button>
        <SavingOverlay isOpen={mutation.isPending} />
        <Button disabled={mutation.isPending} onClick={() => validate() && mutation.mutate()}>إضافة</Button>
      </div>
    </div>
  );
};

/** Iconroute/EditEventHostItem.jsx — PUT /admin/event_host/:id { name, mobile, password? } */
export const EditEventHostForm: React.FC<{ eventId: string; hostId: string }> = ({ eventId, hostId }) => {
  const itemQuery = useQuery({ queryKey: EVENT_HOSTS_KEYS.item(hostId), queryFn: () => eventHostsService.getItem(hostId) });
  if (itemQuery.isLoading) return <LoadingSpinner />;
  const item = itemQuery.data ?? {};
  return (
    <EditEventHostFields
      eventId={eventId}
      hostId={hostId}
      initial={{ name: String(item.name ?? ""), mobile: String(item.mobile ?? "") }}
    />
  );
};

const EditEventHostFields: React.FC<{ eventId: string; hostId: string; initial: { name: string; mobile: string } }> = ({
  eventId,
  hostId,
  initial,
}) => {
  const router = useRouter();
  const [form, setForm] = useState({ ...initial, password: "" });
  const mutation = useMutation({
    mutationFn: () => eventHostsService.update(hostId, form),
    onSuccess: () => {
      toast.success("تم التحديث بنجاح");
      router.push(eventHostsHref(eventId));
    },
    onError: (err) => toast.error(parseApiError(err, "حدث خطأ أثناء التحديث").message),
  });

  return (
    <div className={card}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Input label="الاسم" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input label="رقم الهاتف" dir="ltr" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
        <Input label="كلمة المرور (اختياري)" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => router.push(eventHostsHref(eventId))}>إلغاء</Button>
        <SavingOverlay isOpen={mutation.isPending} />
        <Button
          disabled={mutation.isPending}
          onClick={() => {
            if (!form.name.trim()) return void toast.error("برجاء إدخال الاسم");
            if (!form.mobile.trim()) return void toast.error("برجاء إدخال رقم الهاتف");
            mutation.mutate();
          }}
        >
          حفظ
        </Button>
      </div>
    </div>
  );
};

const EMPTY_MEMBER: HostMemberRow = { name: "", mobile: "", users_count: "1", suit_num: "0" };

/** Iconroute/AddVistoreFromHost.jsx — POST /admin/user_save_event_users per row */
export const AddHostMembersForm: React.FC<{ eventId: string; hostId: string }> = ({ eventId, hostId }) => {
  const router = useRouter();
  const [rows, setRows] = useState<HostMemberRow[]>([{ ...EMPTY_MEMBER }]);
  const mutation = useMutation({
    mutationFn: () => eventHostsService.addMembers(eventId, hostId, rows),
    onSuccess: () => {
      toast.success("تم حفظ جميع الأعضاء بنجاح");
      router.push(eventHostsHref(eventId));
    },
    onError: (err) => toast.error(parseApiError(err, "حدث خطأ أثناء حفظ البيانات").message),
  });
  const update = (i: number, k: keyof HostMemberRow, v: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  return (
    <div className={card}>
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_120px_120px_auto] gap-3 items-end">
          <Input label="الاسم" required value={r.name} onChange={(e) => update(i, "name", e.target.value)} />
          <Input label="رقم الهاتف" required dir="ltr" value={r.mobile} onChange={(e) => update(i, "mobile", e.target.value)} />
          <Input label="العدد" type="number" min={1} value={r.users_count} onChange={(e) => update(i, "users_count", e.target.value)} />
          <Input label="رقم الكرسي" value={r.suit_num} onChange={(e) => update(i, "suit_num", e.target.value)} />
          <button
            type="button"
            title="حذف الصف"
            disabled={rows.length === 1}
            onClick={() => setRows(rows.filter((_, j) => j !== i))}
            className="p-2.5 rounded-lg bg-red-50 text-red-600 disabled:opacity-40 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="outline" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setRows([...rows, { ...EMPTY_MEMBER }])}>إضافة صف</Button>
        <SavingOverlay isOpen={mutation.isPending} />
        <Button
          disabled={mutation.isPending}
          onClick={() => {
            if (rows.some((r) => !r.name.trim() || !r.mobile.trim())) return void toast.error("يرجى إدخال الاسم ورقم الهاتف لكل صف");
            mutation.mutate();
          }}
        >
          حفظ الكل
        </Button>
      </div>
    </div>
  );
};
