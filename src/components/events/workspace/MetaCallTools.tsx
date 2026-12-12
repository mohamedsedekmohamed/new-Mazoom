"use client";

import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { PhoneCall, ShieldCheck } from "lucide-react";
import { mediaService, type MetaCallPermission } from "@/services/media.service";
import { parseApiError } from "@/utils/apiError";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

const PERMISSION_LABELS: Record<string, string> = {
  granted: "مسموح بالاتصال",
  no_permission: "لا يوجد إذن اتصال",
  pending: "بانتظار موافقة العميل",
  expired: "انتهت صلاحية الإذن",
  denied: "رفض العميل الإذن",
};

/**
 * WhatsApp calling via Meta Calling API (/admin/whatsapp_call/*).
 * Business-initiated calls need customer permission and a WebRTC session that Meta answers by webhook,
 * and are not supported for Egyptian (+20) numbers — so this panel covers permission + enabling calls on the number.
 */
export const MetaCallTools: React.FC<{ phone: string; phoneSettingId: string; guestName?: string }> = ({ phone, phoneSettingId, guestName }) => {
  const [permission, setPermission] = useState<MetaCallPermission | null>(null);
  const [confirm, setConfirm] = useState<"request" | "enable" | null>(null);

  const check = useMutation({
    mutationFn: () => mediaService.metaCallPermission(phone, phoneSettingId),
    onSuccess: setPermission,
    onError: (err) => toast.error(parseApiError(err, "تعذر فحص إذن الاتصال").message),
  });

  const request = useMutation({
    mutationFn: () => mediaService.metaCallRequestPermission(phone, phoneSettingId),
    onSuccess: () => {
      toast.success("تم إرسال طلب إذن الاتصال للعميل");
      setConfirm(null);
    },
    onError: (err) => toast.error(parseApiError(err, "فشل إرسال طلب الإذن").message),
  });

  const enable = useMutation({
    mutationFn: () => mediaService.metaCallEnable(phoneSettingId),
    onSuccess: () => {
      toast.success("تم تفعيل المكالمات على رقم الإرسال");
      setConfirm(null);
    },
    onError: (err) => toast.error(parseApiError(err, "فشل تفعيل المكالمات").message),
  });

  const status = permission?.permission?.status;
  const canRequest = permission?.actions?.find((a) => a.action_name === "send_call_permission_request")?.can_perform_action;

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 dark:bg-slate-900/40 px-3 py-2 text-xs">
      <PhoneCall className="h-4 w-4 text-primary" />
      <span className="font-bold text-slate-700 dark:text-slate-200">مكالمات واتساب</span>
      <Button size="sm" variant="ghost" isLoading={check.isPending} leftIcon={<ShieldCheck className="h-3.5 w-3.5" />} onClick={() => check.mutate()}>
        فحص إذن الاتصال
      </Button>
      {status && (
        <span className={status === "granted" ? "font-bold text-emerald-600" : "font-bold text-amber-600"}>{PERMISSION_LABELS[status] ?? status}</span>
      )}
      {permission && status !== "granted" && canRequest !== false && (
        <Button size="sm" variant="secondary" onClick={() => setConfirm("request")}>
          طلب إذن الاتصال
        </Button>
      )}
      <Button size="sm" variant="ghost" className="ms-auto" onClick={() => setConfirm("enable")}>
        تفعيل المكالمات على الرقم
      </Button>

      <Modal
        isOpen={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm === "request" ? "طلب إذن الاتصال" : "تفعيل المكالمات"}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              إلغاء
            </Button>
            <Button
              isLoading={request.isPending || enable.isPending}
              onClick={() => (confirm === "request" ? request.mutate() : enable.mutate())}
            >
              تأكيد
            </Button>
          </div>
        }
      >
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {confirm === "request"
            ? `سيتم إرسال رسالة واتساب (قالب request_call_permission) إلى ${guestName || phone} يطلب فيها الإذن باستقبال مكالمات منك.`
            : "سيتم تفعيل خاصية المكالمات على رقم الإرسال المختار في ميتا، ليتمكن العملاء من الاتصال بكم عبر واتساب."}
        </p>
      </Modal>
    </div>
  );
};
