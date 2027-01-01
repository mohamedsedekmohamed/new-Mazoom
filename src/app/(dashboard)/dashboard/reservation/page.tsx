"use client";

import { useAuth } from "@/context/AuthContext";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { CalendarCheck, Info, Send, X } from "lucide-react";
import { ADMIN_KEYS, adminService } from "@/services/admin.service";
import type { ReservationFilters, ReservationItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { cn } from "@/utils/helpers";
import { GenericCrudView } from "@/components/dashboard/GenericCrudView";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { ReservationReportPanel } from "@/components/reservations/ReservationReportPanel";
import { Button } from "@/components/ui/Button";
import { CopyableText } from "@/components/ui/CopyButton";
import { Input, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";

const GENDER: Record<string, string> = { male: "ذكر", female: "أنثى" };
// Same look as the filters on the events list; coloured while the filter is on
const filterClass =
  "px-3 py-2 rounded-xl text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200";
const activeFilterClass = "border-primary text-primary font-semibold";
const customerName = (r: ReservationItem) => r.user?.name || "-";
const customerMobile = (r: ReservationItem) => r.user?.mobile || r.mobile || "";

export default function ReservationsPage() {
  const { role } = useAuth();
  const isAdmin = role === "admin";
  // Filters shared by the financial report and the list (GET /admin/reservation and /admin/reservation/report)
  const [countryId, setCountryId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const filters = useMemo<ReservationFilters>(
    () => ({ ...(countryId && { countryId }), ...(dateFrom && { dateFrom }), ...(dateTo && { dateTo }) }),
    [countryId, dateFrom, dateTo]
  );
  const hasFilters = Boolean(countryId || dateFrom || dateTo);
  const countriesQuery = useQuery({
    queryKey: ADMIN_KEYS.reservationLists("", 1),
    queryFn: () => adminService.reservations.lists(),
  });

  const [sendTarget, setSendTarget] = useState<ReservationItem | null>(null);
  const [sendPhone, setSendPhone] = useState("");
  const [sendMessage, setSendMessage] = useState("تم دفع الحجز بنجاح");
  const [infoTarget, setInfoTarget] = useState<ReservationItem | null>(null);
  const [isSending, setIsSending] = useState(false);

  const handleSendToPaid = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!sendTarget) return;
    try {
      setIsSending(true);
      await adminService.reservations.sendToPaid({
        reservation_id: sendTarget.id,
        mobile: sendPhone,
        message: sendMessage,
      });
      toast.success("تم إرسال إشعار الدفع بنجاح");
      setSendTarget(null);
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setIsSending(false);
    }
  };

  const handleSendInfo = async () => {
    if (!infoTarget) return;
    try {
      setIsSending(true);
      await adminService.reservations.sendInfoToUser({
        reservation_id: infoTarget.id,
      });
      toast.success("تم إرسال تفاصيل الحجز للمستخدم بنجاح");
      setInfoTarget(null);
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setIsSending(false);
    }
  };

  return (
    // Admins and employees (the backend's reservation APIs must allow employees too, else they answer 403)
    <RoleGuard allowedRoles={["admin", "employee"]}>
      <GenericCrudView<ReservationItem>
        resourceKey="reservations"
        title="الحجوزات"
        icon={<CalendarCheck className="w-6 h-6" />}
        allowedRoles={["admin", "employee"]}
        addHref="/dashboard/reservation/add"
        editHref={(r) => `/dashboard/reservation/edit/${r.id}`}
        filters={filters as Record<string, string>}
        headerExtraActions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="الدولة"
              value={countryId}
              onChange={(e) => setCountryId(e.target.value)}
              className={cn(filterClass, countryId && activeFilterClass)}
            >
              <option value="">كل الدول</option>
              {(countriesQuery.data?.countries ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-1.5 text-xs text-slate-500">
              من
              <input
                type="date"
                dir="ltr"
                aria-label="تاريخ المناسبة من"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(e) => setDateFrom(e.target.value)}
                className={cn(filterClass, dateFrom && activeFilterClass)}
              />
            </label>
            <label className="flex items-center gap-1.5 text-xs text-slate-500">
              إلى
              <input
                type="date"
                dir="ltr"
                aria-label="تاريخ المناسبة إلى"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(e) => setDateTo(e.target.value)}
                className={cn(filterClass, dateTo && activeFilterClass)}
              />
            </label>
            {hasFilters && (
              <Button
                size="sm"
                variant="ghost"
                leftIcon={<X className="w-4 h-4" />}
                onClick={() => {
                  setCountryId("");
                  setDateFrom("");
                  setDateTo("");
                }}
              >
                مسح الفلاتر
              </Button>
            )}
          </div>
        }
        beforeTable={<ReservationReportPanel filters={filters} />}
        service={{
          list: (page, search, f) => adminService.reservations.list(page, search, f as ReservationFilters),
          // Deleting (one row or the selected rows) is admin only
          ...(isAdmin && {  
            destroy: adminService.reservations.destroy,
            multiDelete: adminService.reservations.multiDelete,
          }),
        }}
        getItemLabel={(r) => r.event_name || customerName(r) || `#${r.id}`}
        getDetails={(r) => [
          { label: "رقم الطلب", value: r.order_id ? `#${r.order_id}` : "-" },
          { label: "العميل", value: customerName(r) },
          { label: "الجوال", value: customerMobile(r) || "-" },
          { label: "اسم المناسبة", value: r.event_name || "-" },
          { label: "التاريخ", value: r.event_date || "-" },
          { label: "العنوان", value: r.event_address || "-" },
          { label: "الدولة", value: r.country_name || r.country?.name || "-" },
          { label: "عدد الدعوات", value: r.events_count ?? "-" },
          { label: "سعر الباقة", value: r.package_price ?? "-" },
          { label: "سعر الموظف", value: r.employee_price ?? "-" },
          { label: "الموظف", value: r.employee_name || "-" },
          { label: "نوع الموظف", value: (r.gender && GENDER[r.gender]) || r.gender || "-" },
          { label: "المكتب", value: r.office_name || "-" },
          { label: "نسبة المكتب", value: r.office_rate ?? "-" },
          { label: "الحالة", value: r.status || "-" },
        ]}
        columns={[
          {
            header: "المناسبة",
            render: (r) => (
              <div className="min-w-0">
                <p className="font-semibold text-slate-800 dark:text-slate-100 truncate max-w-[16rem]">{r.event_name || "-"}</p>
                {r.event_date && <p className="text-xs text-slate-400 tabular-nums">{r.event_date}</p>}
              </div>
            ),
          },
          {
            header: "العميل",
            copyable: false, // the name and the number each get their own copy icon
            render: (r) => (
              <div>
                <p>
                  <CopyableText value={customerName(r)} kind="name" />
                </p>
                {customerMobile(r) && (
                  <p className="text-xs text-slate-400 tabular-nums">
                    <CopyableText value={customerMobile(r)} kind="phone">
                      <span dir="ltr">{customerMobile(r)}</span>
                    </CopyableText>
                  </p>
                )}
              </div>
            ),
          },
          { header: "الدولة", render: (r) => r.country_name || r.country?.name || "-" },
          { header: "عدد الدعوات", accessorKey: "events_count" },
          { header: "سعر الباقة", accessorKey: "package_price" },
          { header: "سعر الموظف", accessorKey: "employee_price" },
          { header: "الموظف", accessorKey: "employee_name" },
          { header: "حالة الحجز", accessorKey: "status" },
        ]}
        // The two send buttons are admin only
        extraRowActions={(row) => isAdmin && (
          <>
            <button
              type="button"
              onClick={() => {
                setSendTarget(row);
                setSendPhone(row.mobile || "");
                setSendMessage("تم دفع الحجز بنجاح");
              }}
              className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
              title="إرسال رسالة دفع الحجز"
            >
              <Send className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setInfoTarget(row)}
              className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-600 hover:bg-blue-600 hover:text-white transition-colors cursor-pointer"
              title="إرسال بيانات الحجز للعميل"
            >
              <Info className="w-4 h-4" />
            </button>
          </>
        )}
      />

      <Modal
        isOpen={Boolean(sendTarget)}
        onClose={() => setSendTarget(null)}
        title="إرسال رسالة تأكيد الدفع"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSendToPaid} className="space-y-4">
          <Input
            label="رقم الجوال"
            value={sendPhone}
            onChange={(e) => setSendPhone(e.target.value)}
            required
          />
          <Textarea
            label="نص الرسالة"
            value={sendMessage}
            onChange={(e) => setSendMessage(e.target.value)}
            rows={3}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setSendTarget(null)}>
              إلغاء
            </Button>
            <Button type="submit" isLoading={isSending}>
              إرسال الآن
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(infoTarget)}
        onClose={() => setInfoTarget(null)}
        title="تأكيد إرسال بيانات الحجز"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            هل تريد إرسال تفاصيل الحجز إلى العميل ({infoTarget?.mobile || infoTarget?.employee_name})؟
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setInfoTarget(null)}>
              إلغاء
            </Button>
            <Button isLoading={isSending} onClick={() => void handleSendInfo()}>
              تأكيد الإرسال
            </Button>
          </div>
        </div>
      </Modal>
    </RoleGuard>
  );
}
