"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Save } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { EVENTS_KEYS, eventsService } from "@/services/events.service";
import type { PrivateEventItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import {
  GENDER_OPTIONS,
  ONE_ZERO_OPTIONS,
  appendFields,
  congratulationDefault,
  isOn,
} from "@/utils/eventForm";
import { BackHeader } from "@/components/ui/BackHeader";
import { Button } from "@/components/ui/Button";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input, Select } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { EventMapPicker } from "@/components/events/EventMapPicker";
import { PdfBottomEditor, type PdfBottomChangePayload } from "@/components/events/PdfBottomEditor";
import { QrStampEditor, type QrStampChangePayload } from "@/components/events/QrStampEditor";
import { ToggleField } from "@/components/events/form/ToggleField";
import { UserSearchSelect } from "@/components/events/form/UserSearchSelect";
import { SavingOverlay } from "@/components/ui/SavingOverlay";

const BACK_HREF = "/dashboard/privateinvitations";
const str = (v: unknown, fallback = "") =>
  v === null || v === undefined ? fallback : String(v);

/**
 * Port of legacy AddPrivateinvitations.jsx / EditPrivateinvitations.jsx.
 * POST /admin/custom_events (add) · POST /admin/custom_events/:id (edit) — FormData.
 */
const PrivateInvitationFormInner: React.FC<{
  id?: string;
  initial?: PrivateEventItem;
}> = ({ id, initial: e }) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { role } = useAuth();
  const isEdit = Boolean(id);
  const showAssistant = role !== "employee";

  const [values, setValues] = useState({
    title: str(e?.title),
    name: str(e?.name),
    address: str(e?.address),
    scan_gender: str(e?.scan_gender),
    date: str(e?.date),
    time: str(e?.time),
    color: str(e?.color) || "#000000",
    text_color: str(e?.text_color) || "#000000",
    user_id: str(e?.user_id),
    language: str(e?.language),
    send_type: isEdit ? str(e?.send_type) || "all" : "",
    assistant_id: str(e?.assistant_id),
    scan_assistant_id: str(e?.scan_assistant_id),
    name_qr: isEdit ? (String(e?.name_qr) === "1" ? "1" : "0") : "",
    number_qr: isEdit ? (String(e?.number_qr) === "1" ? "1" : "0") : "",
    employee_support_id: str(e?.employee_support_id),
  });
  const set = (key: keyof typeof values) => (v: string) =>
    setValues((prev) => ({ ...prev, [key]: v }));

  const [showDataPdf, setShowDataPdf] = useState(isOn(e?.show_data_pdf));
  const [congratulationMsg, setCongratulationMsg] = useState(
    congratulationDefault(e?.congratulation_msg)
  );
  const [isReplyVoice, setIsReplyVoice] = useState(isOn(e?.is_reply_voice));

  const storedLng = e?.lng ?? e?.long;
  const [coordsTouched, setCoordsTouched] = useState(Boolean(e?.lat && storedLng));
  const [coords, setCoords] = useState({
    lat: e?.lat ? String(e.lat) : "29.3759",
    lng: storedLng ? String(storedLng) : "47.9774",
  });

  const [qrPayload, setQrPayload] = useState<QrStampChangePayload>({
    qr_x: e?.qr_x ?? 0,
    qr_y: e?.qr_y ?? 0,
    qr_width: e?.qr_width ?? 100,
    qr_height: e?.qr_height ?? 100,
  });
  const [pdfPayload, setPdfPayload] = useState<PdfBottomChangePayload>({
    pdf_bottom: Number(e?.pdf_bottom) || 0,
  });

  const listsQuery = useQuery({
    queryKey: ["event-form", "lists"],
    queryFn: eventsService.getEventFormLists,
  });

  const mutation = useMutation({
    mutationFn: (fd: FormData) =>
      id ? eventsService.updatePrivateEvent(id, fd) : eventsService.createPrivateEvent(fd),
    onSuccess: () => {
      toast.success(isEdit ? "تم تحديث الدعوة!" : "تمت الإضافة بنجاح");
      void queryClient.invalidateQueries({ queryKey: ["private-events"] });
      router.push(BACK_HREF);
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const handleSubmit = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (values.title.trim().length < 2) {
      toast.error("اسم المناسبة يجب أن يكون حرفين على الأقل");
      return;
    }
    if (values.address.trim().length < 3) {
      toast.error("العنوان يجب أن يكون 3 أحرف على الأقل");
      return;
    }
    if (!values.user_id) {
      toast.error("اسم مستخدم مطلوب");
      return;
    }
    if (!isEdit && !pdfPayload.pdf) {
      toast.error("يرجى رفع ملف PDF");
      return;
    }

    const fd = new FormData();
    appendFields(fd, {
      ...values,
      assistant_id: showAssistant ? values.assistant_id : undefined,
      show_data_pdf: showDataPdf ? "1" : "0",
      congratulation_msg: congratulationMsg ? "1" : "0",
      is_reply_voice: isReplyVoice ? "1" : "0",
      // Legacy private-invitation forms use `lng` (not `long`)
      lat: coordsTouched ? coords.lat : undefined,
      lng: coordsTouched ? coords.lng : undefined,
      image: qrPayload.image ?? null,
      qr_x: qrPayload.qr_x,
      qr_y: qrPayload.qr_y,
      qr_width: qrPayload.qr_width,
      qr_height: qrPayload.qr_height,
      image_width: qrPayload.imagewidth ?? e?.image_width ?? undefined,
      image_height: qrPayload.imageheight ?? e?.image_height ?? undefined,
      pdf: pdfPayload.pdf ?? null,
      pdf_bottom: pdfPayload.pdf_bottom,
    });
    mutation.mutate(fd);
  };

  const employees = (listsQuery.data?.employees ?? []).map((x) => ({ label: x.name, value: x.id }));
  const scanEmployees = (listsQuery.data?.scanEmployees ?? []).map((x) => ({
    label: x.name,
    value: x.id,
  }));

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 shadow-sm space-y-6"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input label="اسم المناسبة" value={values.title} onChange={(x) => set("title")(x.target.value)} required />
        <Input label="اسم العيلة" value={values.name} onChange={(x) => set("name")(x.target.value)} required />
        <Input label="موقع المناسبة" value={values.address} onChange={(x) => set("address")(x.target.value)} required />
        <Select label="جنس موظف التسجيل" value={values.scan_gender} onChange={(x) => set("scan_gender")(x.target.value)} placeholder="اختر" required options={GENDER_OPTIONS} />
        <Input label="تاريخ المناسبة" type="date" value={values.date} onChange={(x) => set("date")(x.target.value)} required />
        <Input label="وقت دخول المناسبة" type="time" value={values.time} onChange={(x) => set("time")(x.target.value)} required />
        <Input label="لون QR Code" type="color" value={values.color} onChange={(x) => set("color")(x.target.value)} required />
        <Input label="لون النص" type="color" value={values.text_color} onChange={(x) => set("text_color")(x.target.value)} />
        <UserSearchSelect label="المستخدمين" value={values.user_id} onChange={set("user_id")} required />
        <Select
          label="اللغة"
          value={values.language}
          onChange={(x) => set("language")(x.target.value)}
          placeholder="اختر اللغة"
          required
          options={[
            { label: "العربية", value: "ar" },
            { label: "الانجليزية", value: "en" },
          ]}
        />
        <Select
          label="نوع الإرسال"
          value={values.send_type}
          onChange={(x) => set("send_type")(x.target.value)}
          placeholder="اختر"
          required
          options={[
            { label: "الكل", value: "all" },
            { label: "واتساب", value: "watts" },
            { label: "رسائل", value: "msg" },
          ]}
        />
        {showAssistant && (
          <Select label="موظف الشركة" value={values.assistant_id} onChange={(x) => set("assistant_id")(x.target.value)} placeholder="اختر الموظف" required options={employees} />
        )}
        <Select label="اسم موظف المسح" value={values.scan_assistant_id} onChange={(x) => set("scan_assistant_id")(x.target.value)} placeholder="اختر موظف المسح" required options={scanEmployees} />
        <Select label="إظهار الاسم في QR" value={values.name_qr} onChange={(x) => set("name_qr")(x.target.value)} placeholder="اختر" required options={ONE_ZERO_OPTIONS} />
        <Select label="إظهار الرقم في QR" value={values.number_qr} onChange={(x) => set("number_qr")(x.target.value)} placeholder="اختر" required options={ONE_ZERO_OPTIONS} />
        <Select label="موظف الدعم" value={values.employee_support_id} onChange={(x) => set("employee_support_id")(x.target.value)} placeholder="اختر موظف الدعم" required options={employees} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={showDataPdf}
            onChange={(x) => setShowDataPdf(x.target.checked)}
            className="w-4 h-4 accent-[var(--color-primary)]"
          />
          <span>إرسال البيانات للمستخدمين</span>
        </label>
        <ToggleField label="إرسال رسالة التهنئة عند المسح" checked={congratulationMsg} onChange={setCongratulationMsg} />
        <ToggleField label="تفعيل الرد الصوتي" checked={isReplyVoice} onChange={setIsReplyVoice} />
      </div>

      <EventMapPicker
        value={coords}
        onChange={(c) => {
          setCoords(c);
          setCoordsTouched(true);
        }}
      />

      <PdfBottomEditor
        label="رفع ملف PDF وتحديد مكان الختم"
        initialImage={e?.pdf}
        initialPdfBottom={Number(e?.pdf_bottom) || 0}
        onChange={setPdfPayload}
      />

      <QrStampEditor
        label="صورة الكارنيه مع الـ QR"
        initialImage={e?.image}
        initialQr={e}
        onChange={setQrPayload}
      />

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => router.push(BACK_HREF)}>
          إلغاء
        </Button>
        <Button type="submit" disabled={mutation.isPending} leftIcon={<Save className="w-4 h-4" />}>
          {isEdit ? "تحديث" : "حفظ"}
        </Button>
      </div>
      <SavingOverlay isOpen={mutation.isPending} />
    </form>
  );
};

export const PrivateInvitationFormView: React.FC<{ id?: string }> = ({ id }) => {
  const detailQuery = useQuery({
    queryKey: EVENTS_KEYS.privateDetail(id ?? ""),
    queryFn: () => eventsService.getPrivateEventById(id!),
    enabled: Boolean(id),
  });

  if (id && detailQuery.isLoading) return <LoadingSpinner />;
  if (id && (detailQuery.isError || !detailQuery.data)) {
    return <ErrorFallback error={detailQuery.error} onRetry={() => void detailQuery.refetch()} />;
  }

  return (
    <div className="w-full">
      <BackHeader title={id ? "تعديل مناسبة" : "إضافة مناسبة"} backHref={BACK_HREF} />
      <PrivateInvitationFormInner
        key={id ? `edit-${detailQuery.data?.id}` : "add"}
        id={id}
        initial={detailQuery.data}
      />
    </div>
  );
};
