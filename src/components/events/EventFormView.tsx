"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Save } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { EVENTS_KEYS, eventSendingType, eventsService, type EventSendingType } from "@/services/events.service";
import type { EventItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import {
  GENDER_OPTIONS,
  ONE_ZERO_OPTIONS,
  YES_NO_OPTIONS,
  appendFields,
  congratulationDefault,
  formatSendDate,
  isOn,
  toDateTimeLocal,
} from "@/utils/eventForm";
import { BackHeader } from "@/components/ui/BackHeader";
import { Button } from "@/components/ui/Button";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { FileUploadField } from "@/components/ui/FileUploadField";
import { Input, Select } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { EventMapPicker } from "@/components/events/EventMapPicker";
import { PdfBottomEditor, type PdfBottomChangePayload } from "@/components/events/PdfBottomEditor";
import { QrStampEditor, type QrStampChangePayload } from "@/components/events/QrStampEditor";
import { RemoveExistingFile } from "@/components/events/form/RemoveExistingFile";
import { ToggleField } from "@/components/events/form/ToggleField";
import { UserSearchSelect } from "@/components/events/form/UserSearchSelect";
import { SavingOverlay } from "@/components/ui/SavingOverlay";

interface EventFormViewProps {
  mode: "add" | "edit";
  eventId?: string;
  backHref: string;
  /** Add only: the section the user came from (?sending_type=), preselected in "نوع الإرسال" */
  defaultSendingType?: EventSendingType | null;
}

interface InnerProps extends EventFormViewProps {
  initialEvent?: EventItem;
}

type FileKey = "file" | "image" | "video" | "pdf";

const str = (v: unknown, fallback = "") =>
  v === null || v === undefined ? fallback : String(v);

/**
 * Port of legacy AddAllEvent.jsx / EditAllEvent.jsx — FormData.
 * Add: POST /admin/events/{type} for the picked send type.
 * Edit: POST /admin/events/{type}/:id while the event keeps its type. The type-scoped address forces the
 * type, so a changed type (or an event without one: not_available / empty) goes to the old POST /admin/events/:id,
 * which still accepts sending_type.
 */
const EventFormInner: React.FC<InnerProps> = ({ mode, eventId, backHref, defaultSendingType, initialEvent: e }) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { role } = useAuth();
  const isEdit = mode === "edit";
  /** The event's group as stored; null on add and for events without one */
  const storedType = isEdit ? eventSendingType(e?.sending_type) : null;
  const showAssistant = role !== "employee";

  const [values, setValues] = useState({
    title: str(e?.title),
    name: str(e?.name),
    date: str(e?.date),
    time: str(e?.time),
    send_date: toDateTimeLocal(e?.send_date),
    address: str(e?.address),
    country_id: str(e?.country_id),
    phone_setting_id: str(e?.phone_setting_id),
    assistant_id: str(e?.assistant_id),
    user_id: str(e?.user_id),
    showing_qr: isEdit ? str(e?.showing_qr, "no") || "no" : "",
    enable_resend_again: isEdit ? str(e?.enable_resend_again, "no") || "no" : "",
    have_reminder: isEdit ? str(e?.have_reminder, "no") || "no" : "",
    can_replay_messages: isEdit ? str(e?.can_replay_messages, "no") || "no" : "",
    name_qr: isEdit ? str(e?.name_qr, "0") : "",
    number_qr: isEdit ? str(e?.number_qr, "0") : "",
    resend_qr: isEdit ? str(e?.resend_qr, "0") : "",
    sending_type: isEdit ? str(e?.sending_type) : (defaultSendingType ?? ""),
    send_type: str(e?.send_type),
    template_name: str(e?.template_name),
    template_type: str(e?.template_type),
    gender: str(e?.gender),
    scan_gender: str(e?.scan_gender),
    color: isEdit ? str(e?.color, "#000000") || "#000000" : "#000000",
    text_color: isEdit ? str(e?.text_color, "#000000") || "#000000" : "#000000",
    employee_support_id: str(e?.employee_support_id),
  });
  const set = (key: keyof typeof values) => (v: string) =>
    setValues((prev) => ({ ...prev, [key]: v }));

  const [showDataPdf, setShowDataPdf] = useState(isOn(e?.show_data_pdf));
  const [congratulationMsg, setCongratulationMsg] = useState(
    congratulationDefault(e?.congratulation_msg)
  );
  const [isReplyVoice, setIsReplyVoice] = useState(isOn(e?.is_reply_voice));

  // Legacy Add only sent lat/long once the map was clicked; Edit re-sent the stored values.
  const hasStoredCoords = Boolean(e?.lat && (e?.long || e?.lng));
  const [coordsTouched, setCoordsTouched] = useState(hasStoredCoords);
  const [coords, setCoords] = useState({
    lat: e?.lat ? String(e.lat) : "29.3759",
    lng: e?.long || e?.lng ? String(e.long ?? e.lng) : "47.9774",
  });

  const [eventImage, setEventImage] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [qrPayload, setQrPayload] = useState<QrStampChangePayload>({
    qr_x: e?.qr_x ?? 0,
    qr_y: e?.qr_y ?? 0,
    qr_width: e?.qr_width ?? 0,
    qr_height: e?.qr_height ?? 0,
  });
  const [pdfPayload, setPdfPayload] = useState<PdfBottomChangePayload>({
    pdf_bottom: Number(e?.pdf_bottom) || 0,
  });
  const [removed, setRemoved] = useState<Record<FileKey, boolean>>({
    file: false,
    image: false,
    video: false,
    pdf: false,
  });
  const toggleRemoved = (key: FileKey) => (v: boolean) =>
    setRemoved((prev) => ({ ...prev, [key]: v }));

  const listsQuery = useQuery({
    queryKey: ["event-form", "lists"],
    queryFn: eventsService.getEventFormLists,
  });

  const mutation = useMutation({
    mutationFn: async (fd: FormData) =>
      isEdit && eventId
        ? // same type: its own section's address; changed type: the old address, the only one that accepts the change
          eventsService.updateEvent(eventId, fd, storedType && values.sending_type === storedType ? storedType : null)
        : eventsService.createEvent(fd, eventSendingType(values.sending_type)),
    onSuccess: () => {
      toast.success(isEdit ? "تم التحديث بنجاح" : "تم حفظ المناسبة بنجاح");
      void queryClient.invalidateQueries({ queryKey: EVENTS_KEYS.all });
      router.push(backHref);
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const handleSubmit = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (!values.user_id) {
      toast.error("اسم مستخدم مطلوب");
      return;
    }
    if (!isEdit && !pdfPayload.pdf) {
      // Legacy AddAllEvent marked the PDF section as required.
      toast.error("يرجى رفع ملف PDF");
      return;
    }

    const fd = new FormData();
    appendFields(fd, {
      ...values,
      assistant_id: showAssistant ? values.assistant_id : undefined,
      send_date: values.send_date ? formatSendDate(values.send_date) : undefined,
      show_data_pdf: showDataPdf ? "1" : "0",
      congratulation_msg: congratulationMsg ? "1" : "0",
      is_reply_voice: isReplyVoice ? "1" : "0",
      lat: coordsTouched ? coords.lat : undefined,
      long: coordsTouched ? coords.lng : undefined,
      qr_x: qrPayload.qr_x,
      qr_y: qrPayload.qr_y,
      qr_width: qrPayload.qr_width,
      qr_height: qrPayload.qr_height,
      // Legacy key mapping: HeightWidth → image_width / image_height
      image_width: qrPayload.imagewidth ?? e?.image_width ?? undefined,
      image_height: qrPayload.imageheight ?? e?.image_height ?? undefined,
      pdf_bottom: pdfPayload.pdf_bottom,
      file: eventImage,
      image: qrPayload.image ?? null,
      video: videoFile,
      pdf: pdfPayload.pdf ?? null,
      ...(isEdit ? { country_code: e?.country_code ?? undefined } : {}),
    });

    // Custom template fields are optional: on edit, send "" so clearing them resets to null (Laravel empty → null)
    if (isEdit) {
      if (!values.template_name) fd.append("template_name", "");
      if (!values.template_type) fd.append("template_type", "");
    }

    if (isEdit) {
      // EditAllEvent.jsx: deleted_<key> = 1 when the field ends up with neither a stored nor a new file.
      const newFiles: Record<FileKey, File | null | undefined> = {
        file: eventImage,
        image: qrPayload.image,
        video: videoFile,
        pdf: pdfPayload.pdf,
      };
      (Object.keys(newFiles) as FileKey[]).forEach((key) => {
        const hasNew = Boolean(newFiles[key]);
        const hasStored = Boolean(e?.[key]) && !removed[key];
        fd.append(`deleted_${key}`, hasNew || hasStored ? "0" : "1");
      });
    }

    mutation.mutate(fd);
  };

  const employees = (listsQuery.data?.employees ?? []).map((emp) => ({
    label: emp.name,
    value: emp.id,
  }));

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 shadow-sm space-y-6"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input label="عنوان الحدث" value={values.title} onChange={(x) => set("title")(x.target.value)} required />
        <Input label="اسم العيلة" value={values.name} onChange={(x) => set("name")(x.target.value)} required />
        <Input label="التاريخ" type="date" value={values.date} onChange={(x) => set("date")(x.target.value)} required />
        <Input label="الوقت" type="time" value={values.time} onChange={(x) => set("time")(x.target.value)} required />
        <Input
          label="تاريخ ووقت الإرسال"
          type="datetime-local"
          value={values.send_date}
          onChange={(x) => set("send_date")(x.target.value)}
        />
        <Input label="موقع الحدث" value={values.address} onChange={(x) => set("address")(x.target.value)} required />
        <Select
          label="الدولة"
          value={values.country_id}
          onChange={(x) => set("country_id")(x.target.value)}
          placeholder="اختر الدولة"
          required
          options={(listsQuery.data?.countries ?? []).map((c) => ({ label: c.name, value: c.id }))}
        />
        <Select
          label="رقم الإرسال"
          value={values.phone_setting_id}
          onChange={(x) => set("phone_setting_id")(x.target.value)}
          placeholder="اختر رقم الإرسال"
          required
          options={(listsQuery.data?.phones ?? []).map((p) => ({
            label: `${p.country_name ?? ""} (${p.phone_numer_id ?? ""}) -- رقم الهاتف ${p.phone_number ?? ""}`,
            value: p.id,
          }))}
        />
        {showAssistant && (
          <Select
            label="موظف الشركة"
            value={values.assistant_id}
            onChange={(x) => set("assistant_id")(x.target.value)}
            placeholder="اختر الموظف"
            required
            options={employees}
          />
        )}
        <UserSearchSelect
          label="المستخدم"
          value={values.user_id}
          onChange={set("user_id")}
          required
        />
        <Select label="إظهار QR" value={values.showing_qr} onChange={(x) => set("showing_qr")(x.target.value)} placeholder="اختر" required={!isEdit} options={YES_NO_OPTIONS} />
        <Select label="السماح بإعادة الإرسال" value={values.enable_resend_again} onChange={(x) => set("enable_resend_again")(x.target.value)} placeholder="اختر" required={!isEdit} options={YES_NO_OPTIONS} />
        <Select label="تفعيل التذكير" value={values.have_reminder} onChange={(x) => set("have_reminder")(x.target.value)} placeholder="اختر" required={!isEdit} options={YES_NO_OPTIONS} />
        <Select label="إظهار اسم QR" value={values.name_qr} onChange={(x) => set("name_qr")(x.target.value)} placeholder="اختر" required options={ONE_ZERO_OPTIONS} />
        <Select label="إظهار رقم QR" value={values.number_qr} onChange={(x) => set("number_qr")(x.target.value)} placeholder="اختر" required options={ONE_ZERO_OPTIONS} />
        <Select label="إعادة الإرسال QR" value={values.resend_qr} onChange={(x) => set("resend_qr")(x.target.value)} placeholder="اختر" required options={ONE_ZERO_OPTIONS} />
        <Select label="السماح بالرد" value={values.can_replay_messages} onChange={(x) => set("can_replay_messages")(x.target.value)} placeholder="اختر" required={!isEdit} options={YES_NO_OPTIONS} />
        <Select
          label="نوع الإرسال"
          name="sending_type"
          value={values.sending_type}
          onChange={(x) => set("sending_type")(x.target.value)}
          placeholder="اختر"
          required={!isEdit}
          helperText={
            storedType && values.sending_type && values.sending_type !== storedType
              ? "المناسبة هتتنقل لقسم النوع الجديد في صفحة المناسبات"
              : undefined
          }
          options={[
            { label: "إرسال ميتا", value: "old_send" },
            { label: "إرسال لينك", value: "new_send" },
            // Legacy: "not_available" is only offered when editing
            ...(isEdit ? [{ label: "غير متاح", value: "not_available" }] : []),
          ]}
        />
        <Select
          label="نوع الإرسال (فيديو / صورة / PDF)"
          value={values.send_type}
          onChange={(x) => set("send_type")(x.target.value)}
          placeholder="اختر"
          required
          options={[
            { label: "فيديو (Video)", value: "video" },
            { label: "صورة (Image)", value: "image" },
            { label: "PDF", value: "pdf" },
          ]}
        />
        <Input
          label="اسم قالب واتساب مخصص (اختياري)"
          value={values.template_name}
          onChange={(x) => set("template_name")(x.target.value.trim())}
          placeholder="مثال: custom_wedding_tpl"
          dir="ltr"
        />
        <Select
          label="نوع القالب المخصص (اختياري)"
          value={values.template_type}
          onChange={(x) => set("template_type")(x.target.value)}
          placeholder="بدون (حسب نوع الإرسال)"
          options={[
            { label: "صورة (Image)", value: "image" },
            { label: "PDF", value: "pdf" },
            { label: "فيديو (Video)", value: "video" },
          ]}
        />
        <Select label="جنس موظف الدخول" value={values.gender} onChange={(x) => set("gender")(x.target.value)} placeholder="اختر" required={!isEdit} options={GENDER_OPTIONS} />
        <Select label="جنس موظف التسجيل" value={values.scan_gender} onChange={(x) => set("scan_gender")(x.target.value)} placeholder="اختر" required options={GENDER_OPTIONS} />
        <Input label="اللون" type="color" value={values.color} onChange={(x) => set("color")(x.target.value)} />
        <Input label="لون النص" type="color" value={values.text_color} onChange={(x) => set("text_color")(x.target.value)} />
        <Select
          label="موظف الدعم"
          value={values.employee_support_id}
          onChange={(x) => set("employee_support_id")(x.target.value)}
          placeholder="اختر موظف الدعم"
          options={employees}
        />
      </div>

      <EventMapPicker
        value={coords}
        onChange={(c) => {
          setCoords(c);
          setCoordsTouched(true);
        }}
      />

      <div className="space-y-2">
        <FileUploadField
          label="صورة المناسبة"
          accept="image/*,.pdf"
          file={eventImage}
          existingUrl={removed.file ? null : e?.file}
          onChange={setEventImage}
        />
        <RemoveExistingFile label="الصورة" hasExisting={isEdit && Boolean(e?.file) && !eventImage} removed={removed.file} onToggle={toggleRemoved("file")} />
      </div>

      <div className="space-y-2">
        <FileUploadField
          label="فيديو"
          accept="video/*"
          file={videoFile}
          existingUrl={removed.video ? null : e?.video}
          onChange={setVideoFile}
          maxSizeMB={50}
          previewType="video"
        />
        <RemoveExistingFile label="الفيديو" hasExisting={isEdit && Boolean(e?.video) && !videoFile} removed={removed.video} onToggle={toggleRemoved("video")} />
      </div>

      <div className="space-y-2">
        <QrStampEditor
          label="صورة الكارنيه مع الـ QR"
          initialImage={removed.image ? null : e?.image}
          initialQr={e}
          onChange={setQrPayload}
        />
        <RemoveExistingFile label="صورة الكارنيه" hasExisting={isEdit && Boolean(e?.image) && !qrPayload.image} removed={removed.image} onToggle={toggleRemoved("image")} />
      </div>

      <div className="space-y-2">
        <PdfBottomEditor
          label="رفع ملف PDF وتحديد مكان الختم"
          initialImage={removed.pdf ? null : e?.pdf}
          initialPdfBottom={Number(e?.pdf_bottom) || 0}
          onChange={setPdfPayload}
        />
        <RemoveExistingFile label="ملف PDF" hasExisting={isEdit && Boolean(e?.pdf) && !pdfPayload.pdf} removed={removed.pdf} onToggle={toggleRemoved("pdf")} />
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

      <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
        <Button variant="outline" onClick={() => router.push(backHref)}>
          إلغاء
        </Button>
        <Button type="submit" disabled={mutation.isPending} leftIcon={<Save className="w-4 h-4" />}>
          {isEdit ? "تحديث المناسبة" : "حفظ المناسبة"}
        </Button>
      </div>
      <SavingOverlay isOpen={mutation.isPending} />
    </form>
  );
};

export const EventFormView: React.FC<EventFormViewProps> = ({ mode, eventId, backHref, defaultSendingType }) => {
  const eventQuery = useQuery({
    queryKey: EVENTS_KEYS.detail(eventId ?? ""),
    queryFn: () => eventsService.getEventById(eventId!),
    enabled: mode === "edit" && Boolean(eventId),
  });

  if (mode === "edit" && eventQuery.isLoading) {
    return <LoadingSpinner text="جاري تحميل بيانات المناسبة..." />;
  }

  if (mode === "edit" && (eventQuery.isError || !eventQuery.data)) {
    return <ErrorFallback error={eventQuery.error} onRetry={() => void eventQuery.refetch()} />;
  }

  return (
    <div className="w-full">
      <BackHeader title={mode === "add" ? "إضافة حدث" : "تعديل الحدث"} backHref={backHref} />
      <EventFormInner
        key={mode === "edit" ? `edit-${eventQuery.data?.id ?? eventId}` : "add"}
        mode={mode}
        eventId={eventId}
        backHref={backHref}
        defaultSendingType={defaultSendingType}
        initialEvent={eventQuery.data}
      />
    </div>
  );
};
