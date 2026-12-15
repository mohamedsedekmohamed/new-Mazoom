"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { CalendarDays, Info, MapPin, Package, Pencil, Save, Settings2, UserRound } from "lucide-react";
import { ENV } from "@/constants/env";
import { eventsService } from "@/services/events.service";
import type { EventPackageDetails } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { resolveMediaUrl } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input, Select } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { SavingOverlay } from "@/components/ui/SavingOverlay";

/* ───────────────────────── Read-only event details ───────────────────────── */

const YES_NO: Record<string, string> = { yes: "نعم", no: "لا" };
const SENDING_TYPE: Record<string, string> = {
  old_send: "إرسال ميتا",
  new_send: "إرسال لينك",
  not_available: "غير متاح",
};
const EVENT_GENDER: Record<string, string> = { male: "رجال", female: "نساء" };
const ADDED_BY: Record<string, string> = { admin: "الأدمن", employee: "الموظف", user: "العميل" };
/** Backend placeholder used when the event has no image */
const NO_IMAGE_PLACEHOLDER = /\/no-image\.(png|jpe?g|webp)$/i;
const IMAGE_EXT = /\.(jpe?g|png|gif|webp|svg|bmp|avif)$/i;

function mapValue(map: Record<string, string>, value: string | null | undefined) {
  if (value === null || value === undefined || value === "") return undefined;
  return map[value] ?? value;
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return undefined;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("ar-EG", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

type DetailRow = { label: string; value: React.ReactNode };

function DetailsSection({ title, icon, rows }: { title: string; icon: React.ReactNode; rows: DetailRow[] }) {
  const visible = rows.filter((r) => r.value !== undefined && r.value !== null && r.value !== "");
  if (visible.length === 0) return null;
  return (
    <div className="space-y-3">
      <h3 className="flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-slate-300">
        <span className="text-primary">{icon}</span>
        {title}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {visible.map((r) => (
          <div key={r.label} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700/60 min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{r.label}</p>
            <div className="font-bold text-sm text-slate-800 dark:text-slate-100 break-words">{r.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function EventDetailsCard({ item }: { item: EventPackageDetails }) {
  const lat = Number(item.lat);
  const lng = Number(item.long);
  const hasCoords = item.lat != null && item.long != null && Number.isFinite(lat) && Number.isFinite(lng);
  const mapUrl = hasCoords ? `https://www.google.com/maps?q=${lat},${lng}` : "";

  const imagePath = [item.image, item.file].find(
    (p): p is string => typeof p === "string" && p !== "" && IMAGE_EXT.test(p.split(/[?#]/)[0] ?? p) && !NO_IMAGE_PLACEHOLDER.test(p)
  );
  const imageUrl = imagePath ? resolveMediaUrl(imagePath, ENV.API_BASE_URL) : "";
  const videoUrl = item.video ? resolveMediaUrl(item.video, ENV.API_BASE_URL) : "";
  const otherFile =
    item.file && item.file !== imagePath && !NO_IMAGE_PLACEHOLDER.test(item.file) && !IMAGE_EXT.test(item.file.split(/[?#]/)[0] ?? item.file)
      ? resolveMediaUrl(item.file, ENV.API_BASE_URL)
      : "";

  const link = (href: string, text: string) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
      {text}
    </a>
  );

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-bold">
          <Info className="w-5 h-5 text-primary" />
          <h2 className="text-lg text-slate-800 dark:text-white">بيانات المناسبة</h2>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300">
          للعرض فقط
        </span>
      </div>

      {(imageUrl || videoUrl || otherFile) && (
        <div className="flex flex-wrap gap-3">
          {imageUrl && (
            <a href={imageUrl} target="_blank" rel="noopener noreferrer" title="فتح الصورة">
              <img src={imageUrl} alt={item.title || "event"} className="h-40 max-w-full rounded-xl object-contain bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-700" />
            </a>
          )}
          {videoUrl && <video src={videoUrl} controls playsInline className="h-40 max-w-full rounded-xl bg-black" />}
          {otherFile && <div className="self-end text-sm font-bold">{link(otherFile, "فتح الملف المرفق")}</div>}
        </div>
      )}

      <DetailsSection
        title="المناسبة"
        icon={<CalendarDays className="w-4 h-4" />}
        rows={[
          { label: "عنوان المناسبة", value: item.title || undefined },
          { label: "تاريخ المناسبة", value: item.date || undefined },
          { label: "وقت المناسبة", value: item.time || undefined },
          { label: "نوع الحفل", value: mapValue(EVENT_GENDER, item.gender) },
          {
            label: "اللون",
            value: item.color ? (
              <span className="inline-flex items-center gap-2">
                <span className="w-4 h-4 rounded border border-slate-300 dark:border-slate-600" style={{ backgroundColor: item.color }} />
                <span dir="ltr">{item.color}</span>
              </span>
            ) : undefined,
          },
        ]}
      />

      <DetailsSection
        title="المكان"
        icon={<MapPin className="w-4 h-4" />}
        rows={[
          { label: "القاعة / العنوان", value: item.address || undefined },
          { label: "الموقع", value: item.location || undefined },
          { label: "الدولة", value: item.country ? `${item.country}${item.country_code ? ` (${item.country_code.toUpperCase()})` : ""}` : undefined },
          { label: "الخريطة", value: mapUrl ? link(mapUrl, "فتح على خرائط Google") : undefined },
        ]}
      />

      <DetailsSection
        title="العميل والحجز"
        icon={<UserRound className="w-4 h-4" />}
        rows={[
          { label: "اسم العميل", value: item.user_name || undefined },
          { label: "رقم الهاتف", value: item.phone ? <span dir="ltr">{item.phone}</span> : undefined },
          { label: "تاريخ الحجز", value: item.reservation_date || undefined },
          { label: "أُضيفت بواسطة", value: mapValue(ADDED_BY, item.add_by) },
          { label: "جنس الموظف", value: mapValue({ male: "ذكر", female: "أنثى" }, item.employee_gender) },
        ]}
      />

      <DetailsSection
        title="إعدادات الإرسال"
        icon={<Settings2 className="w-4 h-4" />}
        rows={[
          { label: "نوع الإرسال", value: mapValue(SENDING_TYPE, item.sending_type) },
          { label: "إظهار QR", value: mapValue(YES_NO, item.showing_qr) },
          { label: "تفعيل التذكير", value: mapValue(YES_NO, item.have_reminder) },
          { label: "تم إرسال التذكير", value: mapValue(YES_NO, item.sent_remember) },
          { label: "السماح بالرد", value: mapValue(YES_NO, item.can_replay_messages) },
          { label: "المناسبة مفتوحة", value: mapValue(YES_NO, item.is_open) },
        ]}
      />

      <div className="flex flex-wrap gap-x-6 gap-y-1 pt-4 border-t border-slate-100 dark:border-slate-700 text-xs text-slate-400">
        {item.created_at && <span>تاريخ الإنشاء: {formatDateTime(item.created_at)}</span>}
        {item.updated_at && <span>آخر تحديث: {formatDateTime(item.updated_at)}</span>}
      </div>
    </div>
  );
}

/* ───────────────────────── Editable package form ───────────────────────── */

function PackageFormInner({
  eventId,
  isCustom,
  initial,
}: {
  eventId: string;
  isCustom: boolean;
  initial: EventPackageDetails;
}) {
  const queryClient = useQueryClient();
  const rawPrice = initial.package_price === "مجاناً" ? "0" : String(initial.package_price ?? 0);

  const [invitationCount, setInvitationCount] = useState(
    String(initial.invitation_count ?? 0)
  );
  const [packagePrice, setPackagePrice] = useState(rawPrice);
  const [paymentType, setPaymentType] = useState(initial.payment_type || "cash");
  const [isPaid, setIsPaid] = useState(initial.is_paid || "not_paid");

  const updateMutation = useMutation({
    mutationFn: () =>
      eventsService.updateEventPackage(
        eventId,
        {
          username: initial.user_name || "",
          phone: initial.phone || "",
          reservation_date: initial.reservation_date || initial.date || "",
          invitation_count: Number(invitationCount),
          package_price: Number(packagePrice),
          payment_type: paymentType,
          is_paid: isPaid,
        },
        isCustom
      ),
    onSuccess: () => {
      toast.success("تم تحديث بيانات الباقة بنجاح");
      void queryClient.invalidateQueries({ queryKey: ["event-package", eventId, isCustom] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        updateMutation.mutate();
      }}
      className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-bold">
          <Package className="w-5 h-5 text-primary" />
          <h2 className="text-lg text-slate-800 dark:text-white">تعديل بيانات الباقة</h2>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-primary/10 text-primary">
          <Pencil className="w-3.5 h-3.5" />
          قابل للتعديل
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Input
          label="عدد الدعوات"
          type="number"
          required
          value={invitationCount}
          onChange={(e) => setInvitationCount(e.target.value)}
        />
        <Input
          label="سعر الباقة"
          type="number"
          required
          value={packagePrice}
          onChange={(e) => setPackagePrice(e.target.value)}
        />
        <Select
          label="طريقة الدفع"
          required
          value={paymentType}
          onChange={(e) => setPaymentType(e.target.value)}
          options={[
            { label: "كاش", value: "cash" },
            { label: "كي نت", value: "key_net" },
          ]}
        />
        <Select
          label="حالة الدفع"
          required
          value={isPaid}
          onChange={(e) => setIsPaid(e.target.value)}
          options={[
            { label: "تم الدفع", value: "paid" },
            { label: "غير مدفوع", value: "not_paid" },
          ]}
        />
      </div>

      <div className="flex justify-end pt-2">
        <SavingOverlay isOpen={updateMutation.isPending} />
        <Button
          type="submit"
          disabled={updateMutation.isPending}
          leftIcon={<Save className="w-4 h-4" />}
        >
          حفظ التعديلات
        </Button>
      </div>
    </form>
  );
}

// EventPackageDetails now carries the event fields (title, image, address, …) too
type CustomPackage = EventPackageDetails;

function CustomPackageCard({ item }: { item: CustomPackage }) {
  const rows: Array<[string, React.ReactNode]> = [
    ["اسم العميل", item.user_name],
    ["رقم الهاتف", item.phone],
    ["تاريخ الحجز", item.reservation_date],
    ["تاريخ المناسبة", item.date],
    ["وقت المناسبة", item.time],
    ["العنوان", item.address],
    ["عدد الدعوات", item.invitation_count],
    ["سعر الباقة", item.package_price],
    ["طريقة الدفع", item.payment_type === "key_net" ? "كي نت" : item.payment_type === "cash" ? "كاش" : item.payment_type],
    ["حالة الدفع", item.is_paid === "paid" ? "تم الدفع" : item.is_paid === "not_paid" ? "غير مدفوع" : item.is_paid],
    ["جنس الموظف", item.employee_gender === "male" ? "ذكر" : item.employee_gender === "female" ? "أنثى" : item.employee_gender],
    ["اللون", item.color],
  ];
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 space-y-5">
      <div className="flex items-center gap-2 text-primary font-bold">
        <Package className="w-5 h-5" />
        <h2 className="text-lg text-slate-800 dark:text-white">{item.title || "بيانات الباقة"}</h2>
      </div>
      {item.image && (
        <img src={item.image} alt={item.title || "package"} className="max-h-64 rounded-xl object-contain" />
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {rows.map(([label, value]) => (
          <div key={label} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50">
            <p className="text-xs text-slate-500">{label}</p>
            <p className="font-bold text-sm">{value === undefined || value === null || value === "" ? "-" : value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export const EventPackageTab: React.FC<{ eventId: string; isCustom?: boolean }> = ({
  eventId,
  isCustom = false,
}) => {
  const query = useQuery({
    queryKey: ["event-package", eventId, isCustom],
    queryFn: () => eventsService.getEventPackage(eventId, isCustom),
  });

  if (query.isLoading) return <LoadingSpinner text="جاري تحميل بيانات الباقة..." />;
  if (query.isError || !query.data) {
    return <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />;
  }

  // Legacy private-invitation Package.jsx was read-only (no update_my_package call).
  if (isCustom) return <CustomPackageCard item={query.data} />;

  return (
    <div className="space-y-5">
      <PackageFormInner
        key={`${eventId}-${query.data.invitation_count ?? 0}`}
        eventId={eventId}
        isCustom={isCustom}
        initial={query.data}
      />
      <EventDetailsCard item={query.data} />
    </div>
  );
};
