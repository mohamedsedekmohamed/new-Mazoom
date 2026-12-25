"use client";

import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Phone, PhoneCall, ShieldCheck } from "lucide-react";
import {
  META_CALL_PERMISSION_TEMPLATE,
  metaCallErrorMessage,
  metaCallService,
  readMetaCallAbility,
  type MetaCallLimit,
  type MetaCallPermission,
} from "@/services/metaCall.service";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { MetaCallWindow } from "@/components/events/workspace/MetaCallWindow";
import { useMetaCall } from "@/components/events/workspace/useMetaCall";

const PERMISSION_LABELS: Record<string, string> = {
  permanent: "مسموح بالاتصال (دائم)",
  temporary: "مسموح بالاتصال (مؤقت)",
  granted: "مسموح بالاتصال",
  no_permission: "لا يوجد إذن اتصال",
  pending: "بانتظار موافقة العميل",
  expired: "انتهت صلاحية الإذن",
  denied: "رفض العميل الإذن",
};

const periodLabel = (p: string) => {
  const hours = /^PT(\d+)H$/.exec(p)?.[1];
  if (hours) return `${hours} ساعة`;
  const days = /^P(\d+)D$/.exec(p)?.[1];
  if (days) return Number(days) === 1 ? "يوم" : `${days} أيام`;
  return p;
};
/** e.g. "24 ساعة: 1 من 1، 7 أيام: 1 من 2" */
const limitsText = (limits?: MetaCallLimit[]) =>
  (limits ?? []).map((l) => `${periodLabel(l.time_period)}: ${l.current_usage} من ${l.max_allowed}`).join("، ");

const untilText = (unixSeconds?: number) =>
  unixSeconds
    ? new Date(unixSeconds * 1000).toLocaleString("ar-EG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : "";

/**
 * WhatsApp calls through Meta's Calling API (backend /admin/whatsapp_call/*):
 * 1) check the customer's call permission, 2) ask for it with the approved template if missing,
 * 3–5) call from the browser (WebRTC) and hang up. "تفعيل المكالمات على الرقم" is the one-time setup per number.
 */
export const MetaCallTools: React.FC<{ phone: string; phoneSettingId: string; guestName?: string }> = ({ phone, phoneSettingId, guestName }) => {
  const [permission, setPermission] = useState<MetaCallPermission | null>(null);
  const [confirm, setConfirm] = useState<"request" | "enable" | null>(null);
  const [callbackPermission, setCallbackPermission] = useState(true);
  const [requested, setRequested] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const call = useMetaCall();

  const check = useMutation({
    mutationFn: () => metaCallService.permission(phone, phoneSettingId),
    onSuccess: (p) => {
      setPermission(p);
      setRequested(false);
    },
    onError: (err) => toast.error(metaCallErrorMessage(err, "تعذر فحص إذن الاتصال")),
  });

  const request = useMutation({
    mutationFn: () => metaCallService.requestPermission(phone, phoneSettingId),
    onSuccess: () => {
      toast.success("تم إرسال طلب إذن الاتصال للعميل");
      setRequested(true);
      setConfirm(null);
    },
    onError: (err) => toast.error(metaCallErrorMessage(err, "فشل إرسال طلب الإذن")),
  });

  const enable = useMutation({
    mutationFn: () => metaCallService.enable(phoneSettingId, { callbackPermission }),
    onSuccess: () => {
      toast.success("تم تفعيل المكالمات على رقم الإرسال");
      setConfirm(null);
    },
    onError: (err) => toast.error(metaCallErrorMessage(err, "فشل تفعيل المكالمات")),
  });

  const ability = permission ? readMetaCallAbility(permission) : null;

  const startCall = () => {
    setCallOpen(true);
    void call.start(phone, phoneSettingId);
  };
  const closeCall = () => {
    setCallOpen(false);
    call.reset();
  };

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 dark:bg-slate-900/40 px-3 py-2 text-xs">
      <PhoneCall className="h-4 w-4 text-primary" />
      <span className="font-bold text-slate-700 dark:text-slate-200">مكالمات واتساب</span>
      <Button size="sm" variant="ghost" isLoading={check.isPending} leftIcon={<ShieldCheck className="h-3.5 w-3.5" />} onClick={() => check.mutate()}>
        فحص إذن الاتصال
      </Button>

      {ability?.status && (
        <span className={ability.allowed ? "font-bold text-emerald-600" : "font-bold text-amber-600"}>
          {PERMISSION_LABELS[ability.status] ?? ability.status}
          {ability.status === "temporary" && ability.expiresAt ? ` حتى ${untilText(ability.expiresAt)}` : ""}
        </span>
      )}

      {ability?.canCall && (
        <Button
          size="sm"
          className="bg-emerald-600 hover:bg-emerald-700"
          leftIcon={<Phone className="h-3.5 w-3.5" />}
          disabled={callOpen}
          onClick={startCall}
        >
          اتصال
        </Button>
      )}
      {ability?.allowed && !ability.canCall && (
        <span className="text-amber-700 dark:text-amber-400">
          لا يمكن بدء مكالمة الآن{ability.startLimits?.length ? ` (${limitsText(ability.startLimits)})` : ""}
        </span>
      )}

      {ability && !ability.allowed && ability.canRequest !== false && (
        <Button size="sm" variant="secondary" onClick={() => setConfirm("request")}>
          طلب إذن الاتصال
        </Button>
      )}
      {ability && !ability.allowed && ability.canRequest === false && (
        <span className="text-amber-700 dark:text-amber-400">
          وصلت لحد طلبات الإذن حالياً{ability.requestLimits?.length ? ` (${limitsText(ability.requestLimits)})` : ""}
        </span>
      )}
      {requested && (
        <span className="basis-full text-slate-500 dark:text-slate-400">
          بعد ما العميل يضغط «موافقة» في واتساب، اضغط «فحص إذن الاتصال» مرة أخرى.
        </span>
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
        {confirm === "request" ? (
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            سيتم إرسال رسالة واتساب (قالب {META_CALL_PERMISSION_TEMPLATE}) إلى {guestName || phone} فيها زر موافقة على استقبال مكالمات منك.
          </p>
        ) : (
          <div className="space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <p>سيتم تفعيل المكالمات على رقم الإرسال المختار في ميتا، ليتمكن العملاء من الاتصال بكم عبر واتساب.</p>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 rounded accent-[var(--color-primary)]"
                checked={callbackPermission}
                onChange={(e) => setCallbackPermission(e.target.checked)}
              />
              <span>
                السماح بطلب إذن الاتصال من العملاء (للمكالمات الصادرة)
                <span className="block text-xs text-slate-500 dark:text-slate-400">
                  ألغِ التحديد للأرقام التي تستقبل مكالمات فقط، مثل أرقام مصر.
                </span>
              </span>
            </label>
          </div>
        )}
      </Modal>

      {callOpen && call.state.phase !== "idle" && (
        <MetaCallWindow
          state={call.state}
          name={guestName}
          phone={phone}
          audioRef={call.audioRef}
          onHangUp={call.hangUp}
          onToggleMute={call.toggleMute}
          onClose={closeCall}
        />
      )}
    </div>
  );
};
