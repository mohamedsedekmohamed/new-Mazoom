"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  Bell,
  BellRing,
  Check,
  Copy,
  Download,
  Gift,
  Link2,
  LogIn,
  MapPin,
  MessageSquare,
  QrCode,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { sendEventsService, type EventUserStatus, type MediaType, type SendEventUser, type SendingMode } from "@/services/sendEvents.service";
import { parseApiError } from "@/utils/apiError";
import { cn, safeExternalUrl } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { DateReminderForm, ImageReminderForm } from "@/components/events/reminders/ReminderForms";

/** Guest login link used by the legacy "الرابط" action */
export const EVENT_LOGIN_URL = "https://www.mazoominvitations.com/event-login/";

const MEDIA_TYPES: Array<{ value: MediaType; label: string }> = [
  { value: "image", label: "صورة" },
  { value: "video", label: "فيديو" },
  { value: "pdf", label: "PDF" },
];

export const USER_STATUS: Record<string, { label: string; className: string }> = {
  attend: { label: "تأكيد الحضور", className: "text-green-600" },
  delivered: { label: "لم يتم التأكيد", className: "text-yellow-500" },
  read: { label: "قراءة", className: "text-blue-600" },
  "not-attend": { label: "لم يتم الحضور", className: "text-orange-600" },
  failed: { label: "فشل", className: "text-red-600" },
};

/** Options of "تغيير الحالة" (change_status_event_users) */
export const STATUS_OPTIONS: Array<{ value: EventUserStatus; label: string; className: string }> = [
  { value: "hold", label: "انتظار", className: "text-slate-600" },
  { value: "sent", label: "تم الإرسال", className: "text-sky-600" },
  { value: "delivered", label: "تم التسليم", className: "text-yellow-600" },
  { value: "read", label: "تمت القراءة", className: "text-blue-600" },
  { value: "attend", label: "تأكيد الحضور", className: "text-green-600" },
  { value: "not-attend", label: "اعتذار / لن يحضر", className: "text-orange-600" },
  { value: "failed", label: "فشل", className: "text-red-600" },
];

type RowDialog =
  | { kind: "menu"; row: SendEventUser }
  | { kind: "confirm"; title: string; message: string; run: () => Promise<unknown> }
  /** available 0 = free number (flow); otherwise pick 1…available */
  | { kind: "count"; title: string; available: number; run: (count: number) => Promise<unknown> }
  | { kind: "personal"; row: SendEventUser; mode: "congrats" | "apologize" }
  | { kind: "status"; row: SendEventUser }
  | { kind: "pickType"; title: string; run: (type: MediaType) => Promise<unknown> }
  | { kind: "pickMode"; row: SendEventUser }
  | { kind: "remember"; row: SendEventUser; mode: SendingMode }
  | { kind: "imageReminder"; row: SendEventUser };

export interface GuestRowMenuOptions {
  eventId: string;
  /** new_settings row id of the chosen WhatsApp sender ("" until one is picked) */
  phoneSettingId: string;
  /** Scan employees only get QR + entry */
  scanOnly?: boolean;
  /** The event's own file, attached to the date reminder like the legacy page */
  reminderFileUrl?: string | null;
  /** Refresh the page's lists after an action succeeds */
  onChanged: () => void;
}

/**
 * One guest's "التحكم" menu with every action and its dialogs (legacy KwSend.jsx grouped dropdown).
 * Shared by the event's send tab and a host's guests page so both offer the same actions.
 */
export function useGuestRowMenu({ eventId, phoneSettingId, scanOnly = false, reminderFileUrl, onChanged }: GuestRowMenuOptions) {
  const [dialog, setDialog] = useState<RowDialog | null>(null);
  const [text, setText] = useState("");
  const [count, setCount] = useState(1);

  const close = () => {
    setDialog(null);
    setText("");
    setCount(1);
  };

  const run = useMutation({
    mutationFn: async ({ fn }: { fn: () => Promise<unknown>; success?: string }) => fn(),
    onSuccess: (res, { success }) => {
      const msg = (res as { message?: string } | undefined)?.message;
      toast.success(success ?? msg ?? "تم التنفيذ بنجاح ✅");
      close();
      onChanged();
    },
    onError: (err) => toast.error(parseApiError(err, "حدث خطأ ❌").message),
  });
  const exec = (fn: () => Promise<unknown>, success?: string) => run.mutate({ fn, success });

  const needPhone = () => {
    if (!phoneSettingId) {
      toast.error("من فضلك اختر رقم الإرسال أولاً");
      return false;
    }
    return true;
  };
  const confirm = (title: string, message: string, fn: () => Promise<unknown>) => setDialog({ kind: "confirm", title, message, run: fn });

  const groups = (row: SendEventUser) => {
    const qrBasic = {
      label: "QR أساسي",
      icon: <QrCode className="w-4 h-4" />,
      onClick: () => needPhone() && confirm("تأكيد الإرسال", "هل تريد إرسال QR Code لهذا المستخدم؟", () => sendEventsService.sendQr(row.id, phoneSettingId)),
    };
    const login = {
      label: "دخول",
      icon: <LogIn className="w-4 h-4" />,
      onClick: () => {
        const available = (row.users_count ?? 1) - (row.scan_count ?? 0);
        if (available <= 0) {
          toast.error("لا يمكن تسجيل الدخول، العدد المتاح انتهى ❌");
          return;
        }
        setCount(1);
        setDialog({ kind: "count", title: "تأكيد تسجيل الدخول", available, run: (n) => sendEventsService.login(row.id, n) });
      },
    };
    if (scanOnly) return [{ title: "الإجراءات", items: [qrBasic, login] }];
    return [
      {
        title: "إرسالات جديدة",
        items: [
          { label: "تهنئة جديدة", icon: <Sparkles className="w-4 h-4" />, onClick: () => confirm("تأكيد إرسال التهنئة", "هل تريد إرسال رسالة التهنئة الجديدة لهذا المستخدم؟", () => sendEventsService.extraTemplate("send_congratulation_ar_new", row.id)) },
          { label: "رد اعتذار", icon: <X className="w-4 h-4" />, onClick: () => confirm("تأكيد إرسال الرد", "هل تريد إرسال رد الاعتذار لهذا المستخدم؟", () => sendEventsService.extraTemplate("reply_apologize", row.id)) },
          { label: "تغيير الحالة", icon: <Tag className="w-4 h-4" />, onClick: () => setDialog({ kind: "status", row }) },
          {
            label: "إرسال فلو",
            icon: <Send className="w-4 h-4" />,
            onClick: () => {
              setCount(row.users_count || 1);
              setDialog({ kind: "count", title: "تأكيد إرسال Flow", available: 0, run: (n) => sendEventsService.extraTemplate("send_flow", row.id, n) });
            },
          },
        ],
      },
      {
        title: "عمليات الإرسال",
        items: [
          qrBasic,
          { label: "QR جديد", icon: <RefreshCw className="w-4 h-4" />, onClick: () => needPhone() && confirm("تأكيد الإرسال", "هل تريد إرسال QR جديد لهذا المستخدم؟", () => sendEventsService.sendNewQr(row.id, phoneSettingId)) },
          ...(row.qr_image?.qr_link
            ? [{ label: "تنزيل QR", icon: <Download className="w-4 h-4" />, onClick: () => window.open(safeExternalUrl(row.qr_image!.qr_link), "_blank", "noopener") }]
            : []),
          {
            label: "دعوة لينك",
            icon: <Link2 className="w-4 h-4" />,
            onClick: () => needPhone() && setDialog({ kind: "pickType", title: "إرسال دعوة بالرابط", run: (t) => sendEventsService.sendLinkInvitation(t, phoneSettingId, [row.id]) }),
          },
          { label: "الموقع", icon: <MapPin className="w-4 h-4" />, onClick: () => needPhone() && confirm("تأكيد الإرسال", "هل تريد إرسال موقع المناسبة؟", () => sendEventsService.sendLocation(row.id, phoneSettingId)) },
          { label: "تذكير", icon: <Bell className="w-4 h-4" />, onClick: () => needPhone() && setDialog({ kind: "pickMode", row }) },
          { label: "التذكير بالصورة", icon: <BellRing className="w-4 h-4" />, onClick: () => setDialog({ kind: "imageReminder", row }) },
        ],
      },
      {
        title: "الإجراءات والرسائل",
        items: [
          {
            label: "قبول",
            icon: <Check className="w-4 h-4" />,
            onClick: () => {
              const available = (row.users_count ?? 1) - (row.accept_count ?? 0);
              if (available <= 0) {
                toast.error("لا يمكن القبول، العدد المتاح انتهى ❌");
                return;
              }
              setCount(1);
              setDialog({ kind: "count", title: "تأكيد القبول", available, run: (n) => sendEventsService.accept(row.id, n) });
            },
          },
          { label: "رفض", icon: <X className="w-4 h-4" />, onClick: () => confirm("تأكيد الرفض", "هل تريد رفض هذا المستخدم؟", () => sendEventsService.refuse(row.id)) },
          { label: "تهنئة", icon: <Gift className="w-4 h-4" />, onClick: () => setDialog({ kind: "personal", row, mode: "congrats" }) },
          { label: "اعتذار", icon: <MessageSquare className="w-4 h-4" />, onClick: () => setDialog({ kind: "personal", row, mode: "apologize" }) },
          {
            label: "رسالة تأكيد",
            icon: <Send className="w-4 h-4" />,
            onClick: () =>
              needPhone() &&
              confirm("تأكيد إرسال رسالة التأكيد", `هل تريد إرسال دعوة تأكيد الحضور إلى ${row.name}؟`, () =>
                sendEventsService.sendAttendanceConfirmation([row.id], phoneSettingId)
              ),
          },
        ],
      },
      {
        title: "أدوات إضافية",
        items: [
          login,
          { label: "تحقق QR", icon: <ShieldCheck className="w-4 h-4" />, onClick: () => confirm("تأكيد التحقق", "هل تريد تأكيد التحقق من QR Code لهذا المستخدم؟", () => sendEventsService.verifyQr(row.id)) },
          {
            label: "الرابط",
            icon: <Copy className="w-4 h-4" />,
            onClick: async () => {
              try {
                await navigator.clipboard.writeText(`${EVENT_LOGIN_URL}${row.code ?? ""}`);
                toast.success("تم نسخ رابط الدخول بنجاح ✅");
              } catch {
                toast.error("حصل خطأ أثناء نسخ الرابط ❌");
              }
            },
          },
          { label: "تفاصيل", icon: <Bell className="w-4 h-4" />, onClick: () => needPhone() && confirm("تفاصيل المستخدم", "هل تريد إرسال تفاصيل المناسبة لهذا المستخدم؟", () => sendEventsService.sendDetails([row.id], phoneSettingId)) },
          { label: "زفاف", icon: <Gift className="w-4 h-4" />, onClick: () => needPhone() && confirm("إرسال رسالة زفاف", "هل تريد إرسال رسالة الزفاف لهذا المستخدم؟", () => sendEventsService.sendWedding([row.id], phoneSettingId)) },
        ],
      },
    ];
  };

  const dialogs = (
    <>
      <Modal isOpen={dialog?.kind === "menu"} onClose={close} title={dialog?.kind === "menu" ? `التحكم — ${dialog.row.name}` : ""} maxWidthClass="max-w-xl">
        {dialog?.kind === "menu" && (
          <div className="space-y-4">
            {groups(dialog.row).map((g) => (
              <div key={g.title}>
                <p className="text-xs font-bold text-slate-400 mb-2">{g.title}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {g.items.map((it) => (
                    <button
                      key={it.label}
                      type="button"
                      onClick={() => {
                        setDialog(null);
                        void it.onClick();
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm hover:bg-primary hover:text-white cursor-pointer"
                    >
                      {it.icon}
                      {it.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal isOpen={dialog?.kind === "confirm"} onClose={close} title={dialog?.kind === "confirm" ? dialog.title : ""} maxWidthClass="max-w-sm">
        {dialog?.kind === "confirm" && (
          <div className="space-y-4">
            <p className="text-sm">{dialog.message}</p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={close}>إلغاء</Button>
              <Button isLoading={run.isPending} onClick={() => exec(dialog.run)}>تأكيد</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={dialog?.kind === "count"} onClose={close} title={dialog?.kind === "count" ? dialog.title : ""} maxWidthClass="max-w-sm">
        {dialog?.kind === "count" && (
          <div className="space-y-4">
            {dialog.available > 0 ? (
              <>
                <p className="text-sm">العدد المتاح: <b>{dialog.available}</b></p>
                <Select
                  value={String(count)}
                  onChange={(e) => setCount(Number(e.target.value))}
                  options={Array.from({ length: dialog.available }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))}
                />
              </>
            ) : (
              <Input label="العدد" type="number" min={1} value={count} onChange={(e) => setCount(Math.max(1, Number(e.target.value)))} />
            )}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={close}>إلغاء</Button>
              <Button isLoading={run.isPending} onClick={() => exec(() => dialog.run(count))}>تأكيد</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={dialog?.kind === "pickType"} onClose={close} title={dialog?.kind === "pickType" ? dialog.title : ""} maxWidthClass="max-w-sm">
        {dialog?.kind === "pickType" && (
          <div className="grid grid-cols-3 gap-2">
            {MEDIA_TYPES.map((t) => (
              <Button key={t.value} variant="outline" disabled={run.isPending} onClick={() => exec(() => dialog.run(t.value), "تم الإرسال بنجاح ✅")}>
                {t.label}
              </Button>
            ))}
          </div>
        )}
      </Modal>

      <Modal isOpen={dialog?.kind === "status"} onClose={close} title={dialog?.kind === "status" ? `تغيير حالة — ${dialog.row.name}` : ""} maxWidthClass="max-w-sm">
        {dialog?.kind === "status" && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500">
              الحالة الحالية:{" "}
              <span className={cn("font-bold", USER_STATUS[dialog.row.status ?? ""]?.className)}>
                {STATUS_OPTIONS.find((o) => o.value === dialog.row.status)?.label ?? dialog.row.status ?? "-"}
              </span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              {STATUS_OPTIONS.map((o) => (
                <Button
                  key={o.value}
                  variant="outline"
                  disabled={run.isPending || dialog.row.status === o.value}
                  onClick={() => exec(() => sendEventsService.changeStatus(dialog.row.id, o.value), "تم تغيير الحالة بنجاح ✅")}
                  className={o.className}
                >
                  {o.label}
                </Button>
              ))}
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={dialog?.kind === "pickMode"} onClose={close} title="اختر نوع الإرسال" maxWidthClass="max-w-sm">
        {dialog?.kind === "pickMode" && (
          <div className="grid grid-cols-2 gap-2">
            {(["old", "new"] as const).map((mode) => (
              <Button key={mode} variant="outline" onClick={() => setDialog({ kind: "remember", row: dialog.row, mode })}>
                {mode === "old" ? "إرسال قديم" : "إرسال جديد"}
              </Button>
            ))}
          </div>
        )}
      </Modal>

      <Modal isOpen={dialog?.kind === "remember"} onClose={close} title={dialog?.kind === "remember" ? `تذكير — ${dialog.row.name}` : ""} maxWidthClass="max-w-lg">
        {dialog?.kind === "remember" && (
          <DateReminderForm
            count={1}
            isPending={run.isPending}
            onSubmit={(v) => {
              if (!needPhone()) return;
              exec(
                () =>
                  sendEventsService.sendReminder({
                    eventId,
                    mode: dialog.mode,
                    ...v,
                    phoneSettingId,
                    fileUrl: reminderFileUrl,
                    ids: [dialog.row.id],
                  }),
                "تم إرسال التذكير بنجاح ✅"
              );
            }}
          />
        )}
      </Modal>

      <Modal
        isOpen={dialog?.kind === "imageReminder"}
        onClose={close}
        title={dialog?.kind === "imageReminder" ? `التذكير بالصورة — ${dialog.row.name}` : ""}
        maxWidthClass="max-w-sm"
      >
        {dialog?.kind === "imageReminder" && (
          <ImageReminderForm
            count={1}
            isPending={run.isPending}
            onCancel={close}
            onSubmit={(at) => exec(() => sendEventsService.sendImageReminders([dialog.row.id], at))}
          />
        )}
      </Modal>

      <Modal
        isOpen={dialog?.kind === "personal"}
        onClose={close}
        title={dialog?.kind === "personal" ? `${dialog.mode === "congrats" ? "إرسال تهنئة" : "إرسال اعتذار"} إلى ${dialog.row.name}` : ""}
        maxWidthClass="max-w-lg"
      >
        {dialog?.kind === "personal" && (
          <div className="space-y-4">
            <Textarea label="نص الرسالة" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
            <div className="flex justify-end">
              <Button
                isLoading={run.isPending}
                onClick={() => {
                  if (!text.trim()) {
                    toast.error(dialog.mode === "congrats" ? "يجب كتابة رسالة التهنئة ⚠️" : "يجب كتابة رسالة ⚠️");
                    return;
                  }
                  exec(() =>
                    dialog.mode === "congrats"
                      ? sendEventsService.congratulate(dialog.row.id, text.trim())
                      : sendEventsService.apologize(dialog.row.id, text.trim())
                  );
                }}
              >
                إرسال الآن
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );

  return { openMenu: (row: SendEventUser) => setDialog({ kind: "menu", row }), dialogs };
}
