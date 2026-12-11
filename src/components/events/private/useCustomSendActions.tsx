"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ENV } from "@/constants/env";
import { eventsService } from "@/services/events.service";
import { parseApiError } from "@/utils/apiError";
import { cn, resolveMediaUrl } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { CustomReminderModal } from "@/components/events/private/CustomReminderModal";
import { CustomVoiceMessagesView } from "@/components/events/private/CustomVoiceMessagesView";

type Id = string | number;
export interface CustomSendTarget {
  id: number;
  name: string;
}

const ChoiceButtons = <T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (v: T) => void;
}) => (
  <div className="flex gap-2">
    {options.map((o) => (
      <button
        key={o.value}
        type="button"
        onClick={() => onChange(o.value)}
        className={cn(
          "px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer",
          value === o.value ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-700"
        )}
      >
        {o.label}
      </button>
    ))}
  </div>
);

/**
 * Private-invitation send actions shared by the workspace "الدعوات" tab (legacy Privateinvitations/Event/Send.jsx)
 * and the event-host details page (legacy Report/Details.jsx). Both used feature/sendPageApi.js.
 *
 * Returns action triggers plus a `modals` element that must be rendered once by the caller.
 */
export function useCustomSendActions(eventId: string, onDone?: () => void) {
  const [reminderIds, setReminderIds] = useState<Id[] | null>(null);
  const [customMsg, setCustomMsg] = useState<{ ids: Id[]; text: string; type: "image" | "pdf" | "video" } | null>(null);
  const [personal, setPersonal] = useState<{ ids: Id[]; title: string; type: "congratulation" | "apologize"; text: string } | null>(null);
  const [statusFor, setStatusFor] = useState<{ row: CustomSendTarget; status: "confirm" | "apologize"; count: number } | null>(null);
  const [memoriesFor, setMemoriesFor] = useState<CustomSendTarget | null>(null);
  const [voiceUserId, setVoiceUserId] = useState<Id | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const done = () => onDone?.();
  const onFail = (fallback: string) => (err: unknown) => toast.error(parseApiError(err, fallback).message);
  const plural = (n: number, many: string, one: string) => (n > 1 ? many : one);

  const memoriesQuery = useQuery({
    queryKey: ["private-events", "user-memory", memoriesFor?.id],
    queryFn: () => eventsService.getCustomUserMemory(memoriesFor!.id),
    enabled: Boolean(memoriesFor),
  });

  const invite = useMutation({
    mutationFn: ({ ids, type }: { ids: Id[]; type: "image" | "pdf" }) => eventsService.sendCustomInvitation(eventId, type, ids),
    onSuccess: (_d, { ids }) => {
      toast.success(plural(ids.length, `تم إرسال ${ids.length} دعوات بنجاح`, "تم إرسال الدعوة بنجاح"));
      done();
    },
    onError: onFail("حدث خطأ أثناء الإرسال"),
  });

  const congrats = useMutation({
    mutationFn: (ids: Id[]) => eventsService.sendCongratulationMessages(eventId, ids),
    onSuccess: (_d, ids) => {
      toast.success(plural(ids.length, `تم إرسال رسائل التهنئة لـ ${ids.length} أشخاص بنجاح`, "تم إرسال التهنئة بنجاح"));
      done();
    },
    onError: onFail("فشل إرسال التهنئة"),
  });

  const resendQr = useMutation({
    mutationFn: (ids: Id[]) => eventsService.resendCustomQr(eventId, ids),
    onSuccess: (_d, ids) => {
      toast.success(plural(ids.length, `تم إعادة إرسال ${ids.length} QR بنجاح`, "تم إعادة إرسال الـ QR بنجاح"));
      done();
    },
    onError: onFail("فشل إعادة إرسال الـ QR"),
  });

  const location = useMutation({
    mutationFn: (rowId: Id) => eventsService.sendCustomEventLocation(rowId),
    onSuccess: (d) => toast.success(d.message || "تم إرسال الموقع بنجاح"),
    onError: onFail("فشل إرسال الموقع"),
  });

  const customMsgMutation = useMutation({
    mutationFn: () => eventsService.sendCustomMessage(eventId, customMsg!.text, customMsg!.type, customMsg!.ids),
    onSuccess: () => {
      const n = customMsg?.ids.length ?? 0;
      toast.success(plural(n, `تم إرسال الرسالة المخصصة لـ ${n} أشخاص بنجاح`, "تم إرسال الرسالة المخصصة بنجاح"));
      setCustomMsg(null);
      done();
    },
    onError: onFail("فشل إرسال الرسالة المخصصة"),
  });

  // Legacy sent one request per guest (no bulk endpoint)
  const personalMutation = useMutation({
    mutationFn: async () => {
      for (const id of personal!.ids) {
        await eventsService.sendPersonalCustomMessage({
          custom_event_id: eventId,
          custom_user_id: id,
          type: personal!.type,
          msg: personal!.text,
        });
      }
    },
    onSuccess: () => {
      const n = personal?.ids.length ?? 0;
      toast.success(plural(n, `تم إرسال الرسالة لـ ${n} أشخاص بنجاح`, "تم إرسال الرسالة بنجاح"));
      setPersonal(null);
      done();
    },
    onError: onFail("فشل إرسال الرسالة"),
  });

  const statusMutation = useMutation({
    mutationFn: () => eventsService.updateCustomEventUserStatus(statusFor!.row.id, statusFor!.status, statusFor!.count),
    onSuccess: () => {
      toast.success("تم تحديث الحالة بنجاح");
      setStatusFor(null);
      done();
    },
    onError: onFail("فشل تحديث الحالة"),
  });

  const busy = invite.isPending || congrats.isPending || resendQr.isPending;

  const actions = {
    busy,
    sendInvitation: (ids: Id[], type: "image" | "pdf") => invite.mutate({ ids, type }),
    sendCongratulations: (ids: Id[]) => congrats.mutate(ids),
    resendQr: (ids: Id[]) => resendQr.mutate(ids),
    sendLocation: (rowId: Id) => location.mutate(rowId),
    openCustomMessage: (ids: Id[]) => setCustomMsg({ ids, text: "", type: "image" }),
    openPersonalMessage: (ids: Id[], title: string) => setPersonal({ ids, title, type: "congratulation", text: "" }),
    openStatus: (row: CustomSendTarget) => setStatusFor({ row, status: "confirm", count: 1 }),
    openReminder: (ids: Id[]) => setReminderIds(ids),
    openMemories: (row: CustomSendTarget) => setMemoriesFor(row),
    openHostVoice: (userId: Id) => setVoiceUserId(userId),
    openPreview: (path: string) => setPreview(resolveMediaUrl(path, ENV.API_BASE_URL)),
  };

  const modals = (
    <>
      <CustomReminderModal
        eventId={eventId}
        userIds={reminderIds ?? []}
        isOpen={reminderIds !== null}
        onClose={() => setReminderIds(null)}
        onSent={done}
      />

      <Modal isOpen={Boolean(customMsg)} onClose={() => setCustomMsg(null)} title="رسالة مخصصة" maxWidthClass="max-w-md">
        {customMsg && (
          <div className="space-y-3">
            <ChoiceButtons
              value={customMsg.type}
              onChange={(type) => setCustomMsg({ ...customMsg, type })}
              options={[
                { value: "image", label: "صورة" },
                { value: "pdf", label: "PDF" },
                { value: "video", label: "فيديو" },
              ]}
            />
            <Textarea rows={4} value={customMsg.text} onChange={(e) => setCustomMsg({ ...customMsg, text: e.target.value })} placeholder="نص الرسالة" />
            <div className="flex justify-end">
              <Button isLoading={customMsgMutation.isPending} onClick={() => (customMsg.text.trim() ? customMsgMutation.mutate() : toast.error("يرجى إدخال نص الرسالة أولاً"))}>
                إرسال ({customMsg.ids.length})
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={Boolean(personal)} onClose={() => setPersonal(null)} title={personal?.title ?? ""} maxWidthClass="max-w-md">
        {personal && (
          <div className="space-y-3">
            <ChoiceButtons
              value={personal.type}
              onChange={(type) => setPersonal({ ...personal, type })}
              options={[
                { value: "congratulation", label: "تهنئة" },
                { value: "apologize", label: "اعتذار" },
              ]}
            />
            <Textarea rows={4} value={personal.text} onChange={(e) => setPersonal({ ...personal, text: e.target.value })} placeholder="نص الرسالة" />
            <div className="flex justify-end">
              <Button isLoading={personalMutation.isPending} onClick={() => (personal.text.trim() ? personalMutation.mutate() : toast.error("يرجى إدخال نص الرسالة"))}>
                إرسال ({personal.ids.length})
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={Boolean(statusFor)} onClose={() => setStatusFor(null)} title={`تحديث حالة ${statusFor?.row.name ?? ""}`} maxWidthClass="max-w-sm">
        {statusFor && (
          <div className="space-y-3">
            <ChoiceButtons
              value={statusFor.status}
              onChange={(status) => setStatusFor({ ...statusFor, status })}
              options={[
                { value: "confirm", label: "تأكيد" },
                { value: "apologize", label: "اعتذار" },
              ]}
            />
            <Input label="العدد" type="number" min={1} value={statusFor.count} onChange={(e) => setStatusFor({ ...statusFor, count: Math.max(1, Number(e.target.value)) })} />
            <div className="flex justify-end">
              <Button isLoading={statusMutation.isPending} onClick={() => statusMutation.mutate()}>حفظ</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={Boolean(memoriesFor)} onClose={() => setMemoriesFor(null)} title={`ذكريات ${memoriesFor?.name ?? ""}`} maxWidthClass="max-w-3xl">
        {memoriesQuery.isLoading ? (
          <p className="text-sm text-slate-400 text-center py-6">جاري التحميل...</p>
        ) : memoriesQuery.isError ? (
          <p className="text-sm text-red-500 text-center py-6">فشل تحميل الذكريات</p>
        ) : (memoriesQuery.data?.length ?? 0) === 0 ? (
          <p className="text-sm text-slate-400 text-center py-6">لا توجد ذكريات</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {memoriesQuery.data!.map((m) => {
              const src = m.image || m.file;
              return src ? (
                <img
                  key={m.id}
                  src={resolveMediaUrl(src, ENV.API_BASE_URL)}
                  alt="memory"
                  className="rounded-xl object-cover w-full h-40 cursor-pointer"
                  onClick={() => setPreview(resolveMediaUrl(src, ENV.API_BASE_URL))}
                />
              ) : null;
            })}
          </div>
        )}
      </Modal>

      <Modal isOpen={voiceUserId !== null} onClose={() => setVoiceUserId(null)} title="الرسائل الصوتية" maxWidthClass="max-w-2xl">
        {voiceUserId !== null && <CustomVoiceMessagesView eventId={eventId} hostUserId={String(voiceUserId)} />}
      </Modal>

      <Modal isOpen={Boolean(preview)} onClose={() => setPreview(null)} title="معاينة" maxWidthClass="max-w-2xl">
        {preview && <img src={preview} alt="preview" className="w-full max-h-[75vh] object-contain rounded-xl" />}
      </Modal>
    </>
  );

  return { actions, modals };
}
