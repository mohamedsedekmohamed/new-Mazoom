"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { AlertCircle, Check, CheckCheck, MessageCircle, Send, Zap } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import { parseApiError } from "@/utils/apiError";
import { Button } from "@/components/ui/Button";
import { eventsService } from "@/services/events.service";
import { mediaService, type MetaMessageStatus } from "@/services/media.service";
import { GUESTS_KEYS, guestsService } from "@/services/guests.service";
import type { EventUserItem } from "@/types";
import { cn } from "@/utils/helpers";
import { Input, Select } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { MetaCallTools } from "@/components/events/workspace/MetaCallTools";

const TEMPLATE_LABELS: Record<string, string> = {
  wedding_data_v1_ar: "تم وصل الدعوة",
  wedding_data_v2_ar: "تم استلام الكود",
  wedding_data_v_ar__10: "تم إرسال الكود بعد التحديث",
  wedding_data_v12_ar: "نص رسالة الاعتذار",
  send_congratulation_ar_new: "رد رسالة التهنئة",
  car_msg5__: "نص الرد على رسالة التهنئة من الموبايل",
  wedding_data_v7_ar: "تم إرسال موقع المناسبة",
  wedding_data_v3_ar: "نعم / لا",
};

function decodeTemplate(text?: string) {
  if (!text) return "";
  return TEMPLATE_LABELS[text] ?? text.replace(/flow_(\d+)/gi, "قبل عدد دعوات $1");
}

/** Meta delivery status: ✓ sent · ✓✓ delivered · blue ✓✓ read · ! failed */
const MetaStatusMark: React.FC<{ status?: MetaMessageStatus | null; label?: string | null }> = ({ status, label }) => {
  if (!status || status === "received") return null;
  const title = label || status;
  if (status === "failed") return <AlertCircle className="h-3.5 w-3.5 text-red-200" aria-label={title} />;
  if (status === "read") return <CheckCheck className="h-3.5 w-3.5 text-sky-200" aria-label={title} />;
  if (status === "delivered") return <CheckCheck className="h-3.5 w-3.5" aria-label={title} />;
  return <Check className="h-3.5 w-3.5" aria-label={title} />;
};

export const WhatsappMetaTab: React.FC<{ eventId: string; isCustom?: boolean }> = ({
  eventId,
  isCustom = false,
}) => {
  const [phoneSettingId, setPhoneSettingId] = useState("");
  const [pickedVisitor, setPickedVisitor] = useState<EventUserItem | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 400);
  const [newMessage, setNewMessage] = useState("");
  const queryClient = useQueryClient();

  const phonesQuery = useQuery({
    queryKey: ["whatsapp-meta", "phones"],
    queryFn: eventsService.getEventFormLists,
  });

  const visitorsQuery = useQuery({
    queryKey: GUESTS_KEYS.visitors(eventId, page, debounced, isCustom),
    queryFn: () => guestsService.getEventVisitors(eventId, page, debounced, isCustom),
  });
  const visitors = visitorsQuery.data?.data ?? [];
  const lastPage = visitorsQuery.data?.meta?.last_page ?? 1;
  // legacy page opened the first guest automatically
  const selectedVisitor = pickedVisitor ?? visitors[0] ?? null;

  const chatQuery = useQuery({
    queryKey: ["watts-chat", selectedVisitor?.mobile, phoneSettingId],
    refetchInterval: 15_000, // statuses arrive by webhook: refresh while the chat is open
    queryFn: () =>
      mediaService.getWattsChatMeta({
        phone: selectedVisitor!.mobile,
        phone_numer_id: phoneSettingId,
      }),
    enabled: Boolean(selectedVisitor?.mobile && phoneSettingId),
  });

  const sendMutation = useMutation({
    mutationFn: () =>
      mediaService.sendWattsMessage({ phone: selectedVisitor!.mobile, phone_numer_id: phoneSettingId, message: newMessage.trim() }),
    onSuccess: () => {
      setNewMessage("");
      void queryClient.invalidateQueries({ queryKey: ["watts-chat", selectedVisitor?.mobile, phoneSettingId] });
    },
    onError: (err) => toast.error(parseApiError(err, "حدث خطأ أثناء إرسال الرسالة").message),
  });
  const send = () => {
    if (!phoneSettingId) return void toast.error("الرجاء اختيار رقم الواتساب للإرسال");
    if (!selectedVisitor) return void toast.error("الرجاء اختيار مستخدم");
    if (!newMessage.trim()) return void toast.error("اكتب رسالة أولاً");
    sendMutation.mutate();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-4">
        <Select
          label="رقم الإرسال"
          value={phoneSettingId}
          onChange={(e) => setPhoneSettingId(e.target.value)}
          placeholder="اختر رقم الواتساب لعرض المحادثة..."
          options={(phonesQuery.data?.phones ?? []).map((p) => ({
            label: `${p.country_name || ""} (${p.phone_numer_id || ""})${p.phone_number ? ` - ${p.phone_number}` : ""}`,
            // API expects the new_settings row id, not the raw Meta phone number id
            value: String(p.id),
          }))}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-[420px]">
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-3 space-y-2 max-h-[500px] overflow-y-auto">
          <h3 className="text-sm font-bold px-2 py-1 text-slate-700 dark:text-slate-200">
            قائمة المدعوين ({visitorsQuery.data?.meta?.total ?? visitors.length})
          </h3>
          <Input placeholder="بحث..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          {visitors.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setPickedVisitor(v)}
              className={cn(
                "w-full text-right p-3 rounded-xl transition-colors border cursor-pointer",
                selectedVisitor?.id === v.id
                  ? "bg-primary/10 border-primary/40 text-primary"
                  : "border-transparent hover:bg-slate-50 dark:hover:bg-slate-900/40"
              )}
            >
              <p className="font-bold text-sm">{v.name}</p>
              <p className="text-xs text-slate-400">{v.mobile}</p>
            </button>
          ))}
          {lastPage > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs">
              <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage((x) => x - 1)}>السابق</Button>
              <span>{page} / {lastPage}</span>
              <Button size="sm" variant="ghost" disabled={page >= lastPage} onClick={() => setPage((x) => x + 1)}>التالي</Button>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 flex flex-col gap-3">
          {selectedVisitor?.mobile && phoneSettingId && (
            <MetaCallTools phone={selectedVisitor.mobile} phoneSettingId={phoneSettingId} guestName={selectedVisitor.name} />
          )}
          {!selectedVisitor || !phoneSettingId ? (
            <div className="m-auto text-center text-slate-400 space-y-2">
              <MessageCircle className="w-10 h-10 mx-auto opacity-40" />
              <p className="text-sm">اختر رقم الإرسال ثم اختر مدعواً لعرض محادثة واتساب ميتا</p>
            </div>
          ) : chatQuery.isLoading ? (
            <LoadingSpinner text="جاري تحميل المحادثة..." />
          ) : (chatQuery.data ?? []).length === 0 ? (
            <p className="m-auto text-sm text-slate-400">لا توجد رسائل مسجلة لهذا الرقم</p>
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-[450px]">
              {(chatQuery.data ?? []).map((msg, i) => (
                <div
                  key={msg.id ?? i}
                  className={cn(
                    "p-3 rounded-xl text-sm max-w-[85%]",
                    Number(msg.is_sent_by_me) === 1
                      ? "bg-primary text-white ml-auto"
                      : "bg-slate-100 dark:bg-slate-900/60 mr-auto"
                  )}
                >
                  {msg.template_name && (
                    <div className="mb-1 text-xs opacity-80 flex items-center gap-1">
                      <Zap className="w-3 h-3" /> قالب رسالة: {decodeTemplate(msg.template_name)}
                    </div>
                  )}
                  {!(msg.message && TEMPLATE_LABELS[msg.message] && msg.template_name) && (
                    <p className="whitespace-pre-wrap">{decodeTemplate(msg.message ?? undefined) || (msg.template_name ? "" : "📎 رسالة وسائط")}</p>
                  )}
                  {msg.status === "failed" && (msg.error_message || msg.error_code) && (
                    <p className="mt-1 rounded-lg bg-red-500/15 px-2 py-1 text-[11px] text-red-100">
                      {msg.error_code ? `#${msg.error_code} ` : ""}
                      {msg.error_message}
                    </p>
                  )}
                  <span className="mt-1 flex items-center gap-1.5 text-[10px] opacity-80">
                    <span>{msg.read_at || msg.delivered_at || msg.sent_at || msg.created_at}</span>
                    {Number(msg.is_sent_by_me) === 1 && <MetaStatusMark status={msg.status} label={msg.status_ar} />}
                  </span>
                </div>
              ))}
            </div>
          )}
          {selectedVisitor && phoneSettingId && (
            <form
              className="flex gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-700"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <Input value={newMessage} onChange={(e) => setNewMessage(e.target.value)} placeholder="اكتب رسالة..." />
              <Button type="submit" isLoading={sendMutation.isPending} leftIcon={<Send className="w-4 h-4" />}>إرسال</Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
