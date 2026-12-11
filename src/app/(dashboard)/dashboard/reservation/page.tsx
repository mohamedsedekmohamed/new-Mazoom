"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { CalendarCheck, Info, Send } from "lucide-react";
import { adminService } from "@/services/admin.service";
import type { ReservationItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { GenericCrudView } from "@/components/dashboard/GenericCrudView";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";

export default function ReservationsPage() {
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
    <>
      <GenericCrudView<ReservationItem>
        resourceKey="reservations"
        title="الحجوزات"
        icon={<CalendarCheck className="w-6 h-6" />}
        allowedRoles={["admin", "employee"]}
        addHref="/dashboard/reservation/add"
        editHref={(r) => `/dashboard/reservation/edit/${r.id}`}
        previewImageAccessor={(r) => r.image}
        service={{
          list: adminService.reservations.list,
          destroy: adminService.reservations.destroy,
          multiDelete: adminService.reservations.multiDelete,
        }}
        getItemLabel={(r) => r.event_name || r.employee_name || `#${r.id}`}
        getDetails={(r) => [
          { label: "اسم المناسبة", value: r.event_name || r.name || "-" },
          { label: "التاريخ", value: r.event_date || "-" },
          { label: "العنوان", value: r.event_address || "-" },
          { label: "عدد الدعوات", value: r.events_count ?? "-" },
          { label: "السعر", value: r.package_price ?? "-" },
          { label: "الجوال", value: r.mobile || "-" },
          { label: "الموظف", value: r.employee_name || "-" },
          { label: "المكتب", value: r.office_name || "-" },
          { label: "الحالة", value: r.status || "-" },
        ]}
        columns={[
          { header: "#", render: (_r, _i, idx) => idx },
          { header: "الموظف", accessorKey: "employee_name" },
          { header: "عدد الدعوات", accessorKey: "events_count" },
          { header: "الجوال", accessorKey: "mobile" },
          { header: "سعر الباقة", accessorKey: "package_price" },
          { header: "حالة الحجز", accessorKey: "status" },
        ]}
        extraRowActions={(row) => (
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
    </>
  );
}
