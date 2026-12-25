"use client";

import React, { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  AlertCircle,
  Check,
  CheckCheck,
  Clock,
  Loader2,
  MessageCircle,
  QrCode,
  Search,
  Send,
  UserRound,
  Users,
  Zap,
} from "lucide-react";
import { ENV } from "@/constants/env";
import { useDebounce } from "@/hooks/useDebounce";
import { parseApiError } from "@/utils/apiError";
import { Button } from "@/components/ui/Button";
import { eventsService } from "@/services/events.service";
import { mediaService, type MetaMessageStatus } from "@/services/media.service";
import { GUESTS_KEYS, guestsService } from "@/services/guests.service";
import type { EventUserItem } from "@/types";
import { cn, resolveMediaUrl } from "@/utils/helpers";
import { Select } from "@/components/ui/Input";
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
  if (status === "failed") return <AlertCircle className="h-3.5 w-3.5 text-red-500" aria-label={title} />;
  if (status === "read") return <CheckCheck className="h-3.5 w-3.5 text-sky-500" aria-label={title} />;
  if (status === "delivered") return <CheckCheck className="h-3.5 w-3.5 text-slate-400" aria-label={title} />;
  return <Check className="h-3.5 w-3.5 text-slate-400" aria-label={title} />;
};

/** "المكرمة / منال سلمي" → "م" (first letter of the actual name) */
function initialOf(name?: string | null) {
  const clean = (name ?? "").split("/").pop()?.trim() ?? "";
  return clean.charAt(0) || "?";
}

const Avatar: React.FC<{ name?: string | null; size?: "sm" | "md" | "lg" }> = ({ name, size = "md" }) => (
  <span
    className={cn(
      "inline-flex items-center justify-center rounded-full bg-primary/15 text-primary font-extrabold shrink-0",
      size === "sm" && "w-9 h-9 text-sm",
      size === "md" && "w-11 h-11 text-base",
      size === "lg" && "w-20 h-20 text-3xl"
    )}
    aria-hidden="true"
  >
    {initialOf(name)}
  </span>
);

const hasAttended = (v?: EventUserItem | null) => v?.scan === "yes";

function formatTime(value?: string | null) {
  if (!value) return "";
  const d = new Date(value.includes("T") || value.endsWith("Z") ? value : value.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function formatDateTime(value?: string | null) {
  if (!value) return "—";
  const d = new Date(value.includes("T") || value.endsWith("Z") ? value : value.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("en-GB", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

/** The guest's QR: an image path/URL from the API is shown as is; anything else is the raw code (shown as text). */
function qrImageUrl(qr?: string | null) {
  if (!qr) return "";
  const looksLikeImage = /^(https?:|blob:|data:image\/)/i.test(qr) || /\.(png|jpe?g|webp|svg|gif)(\?|#|$)/i.test(qr);
  return looksLikeImage ? resolveMediaUrl(qr, ENV.API_BASE_URL) : "";
}

const DetailRow: React.FC<{ icon: React.ReactNode; label: string; children: React.ReactNode }> = ({ icon, label, children }) => (
  <div className="flex items-center justify-between gap-2 text-sm">
    <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
      {icon}
      {label}
    </span>
    <span className="font-bold text-slate-800 dark:text-slate-100 text-left">{children}</span>
  </div>
);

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
  const messagesEndRef = useRef<HTMLDivElement>(null);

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

  const chatKey = ["watts-chat", selectedVisitor?.mobile, phoneSettingId] as const;
  const chatQuery = useQuery({
    queryKey: chatKey,
    refetchInterval: 15_000, // statuses arrive by webhook: refresh while the chat is open
    queryFn: () =>
      mediaService.getWattsChatMeta({
        phone: selectedVisitor!.mobile,
        phone_numer_id: phoneSettingId,
      }),
    enabled: Boolean(selectedVisitor?.mobile && phoneSettingId),
  });
  const messages = chatQuery.data ?? [];

  // keep the newest message in view (legacy WhatsApp-style chat)
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, selectedVisitor?.id]);

  const sendMutation = useMutation({
    mutationFn: () =>
      mediaService.sendWattsMessage({ phone: selectedVisitor!.mobile, phone_numer_id: phoneSettingId, message: newMessage.trim() }),
    onSuccess: () => {
      setNewMessage("");
      void queryClient.invalidateQueries({ queryKey: chatKey });
    },
    onError: (err) => toast.error(parseApiError(err, "حدث خطأ أثناء إرسال الرسالة").message),
  });
  const send = () => {
    if (sendMutation.isPending) return;
    if (!phoneSettingId) return void toast.error("الرجاء اختيار رقم الواتساب للإرسال");
    if (!selectedVisitor) return void toast.error("الرجاء اختيار مستخدم");
    if (!newMessage.trim()) return void toast.error("اكتب رسالة أولاً");
    sendMutation.mutate();
  };

  const qrUrl = qrImageUrl(selectedVisitor?.qr);
  const qrCode = selectedVisitor?.uu_id || (!qrUrl ? selectedVisitor?.qr : "") || "";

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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* ── 1. Guests list ───────────────────────────────────────────── */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 flex flex-col h-[620px] overflow-hidden">
          <div className="p-3 space-y-2 border-b border-slate-100 dark:border-slate-700">
            <h3 className="text-sm font-bold px-1 text-slate-700 dark:text-slate-200">
              قائمة المدعوين ({visitorsQuery.data?.meta?.total ?? visitors.length})
            </h3>
            <div className="relative">
              <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 right-3 text-slate-400 pointer-events-none" />
              <input
                type="search"
                placeholder="بحث عن اسم أو رقم..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full h-10 pr-9 pl-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 ring-primary focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto relative">
            {visitorsQuery.isFetching && visitors.length > 0 && (
              <Loader2 className="w-4 h-4 animate-spin text-primary absolute top-2 left-2" />
            )}
            {visitorsQuery.isLoading ? (
              <LoadingSpinner />
            ) : visitors.length === 0 ? (
              <p className="text-center text-sm text-slate-400 mt-10">لا يوجد بيانات</p>
            ) : (
              visitors.map((v) => {
                const active = selectedVisitor?.id === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setPickedVisitor(v)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 text-right border-b border-slate-50 dark:border-slate-700/50 transition-colors cursor-pointer",
                      active ? "bg-primary/10" : "hover:bg-slate-50 dark:hover:bg-slate-900/40"
                    )}
                  >
                    <Avatar name={v.name} />
                    <div className="min-w-0 flex-1">
                      <p className={cn("font-bold text-sm truncate", active ? "text-primary" : "text-slate-800 dark:text-slate-100")}>{v.name}</p>
                      <p className="text-xs text-slate-400 tabular-nums text-right" dir="ltr">{v.mobile}</p>
                      <p className={cn("text-[11px] mt-0.5 font-semibold", hasAttended(v) ? "text-emerald-600" : "text-slate-400")}>
                        {hasAttended(v) ? "✓ تم الحضور" : "لم يحضر بعد"}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {lastPage > 1 && (
            <div className="flex items-center justify-between p-2 border-t border-slate-100 dark:border-slate-700 text-xs">
              <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage((x) => x - 1)}>السابق</Button>
              <span className="text-slate-500">صفحة {page} من {lastPage}</span>
              <Button size="sm" variant="ghost" disabled={page >= lastPage} onClick={() => setPage((x) => x + 1)}>التالي</Button>
            </div>
          )}
        </div>

        {/* ── 2. Chat ───────────────────────────────────────────────────── */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 flex flex-col h-[620px] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/40">
            <div className="flex items-center gap-3 min-w-0">
              {selectedVisitor && <Avatar name={selectedVisitor.name} size="sm" />}
              <div className="min-w-0">
                <p className="font-bold text-sm text-slate-800 dark:text-white truncate">{selectedVisitor?.name || "اختر مدعواً"}</p>
                {selectedVisitor?.mobile && (
                  <p className="text-[11px] text-slate-500 tabular-nums text-right" dir="ltr">{selectedVisitor.mobile}</p>
                )}
              </div>
            </div>
            {selectedVisitor?.mobile && phoneSettingId && (
              <MetaCallTools
                // a fresh panel per guest/number, so one guest's permission is never shown for another
                key={`${selectedVisitor.mobile}|${phoneSettingId}`}
                phone={selectedVisitor.mobile}
                phoneSettingId={phoneSettingId}
                guestName={selectedVisitor.name}
              />
            )}
          </div>

          <div className="wa-wallpaper flex-1 overflow-y-auto p-4">
            {!selectedVisitor || !phoneSettingId ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400 gap-2">
                <span className="w-16 h-16 rounded-full bg-white/70 dark:bg-slate-800/70 flex items-center justify-center shadow-sm">
                  <MessageCircle className="w-8 h-8 opacity-60" />
                </span>
                <p className="text-sm font-semibold">اختر رقم الإرسال ثم اختر مدعواً لعرض محادثة واتساب ميتا</p>
              </div>
            ) : chatQuery.isLoading ? (
              <LoadingSpinner text="جاري تحميل المحادثة..." />
            ) : messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center gap-2">
                <span className="w-16 h-16 rounded-full bg-white/70 dark:bg-slate-800/70 flex items-center justify-center text-2xl shadow-sm">💬</span>
                <p className="font-bold text-slate-700 dark:text-slate-200">لا توجد رسائل</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">ابدأ المحادثة مع {selectedVisitor.name}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {messages.map((msg, i) => {
                  const mine = Number(msg.is_sent_by_me) === 1;
                  const stamp = msg.read_at || msg.delivered_at || msg.sent_at || msg.created_at;
                  return (
                    <div key={msg.id ?? i} className={cn("flex", mine ? "justify-start" : "justify-end")}>
                      <div
                        className={cn(
                          "relative max-w-[80%] px-3 py-2 rounded-xl shadow-sm text-sm",
                          mine
                            ? "bg-[#d9fdd3] dark:bg-[#005c4b] text-slate-800 dark:text-slate-100 rounded-tr-none"
                            : "bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-tl-none"
                        )}
                      >
                        {msg.template_name && (
                          <div className="mb-1.5 rounded-md bg-black/5 dark:bg-white/10 px-2 py-1 border-s-2 border-teal-500">
                            <span className="flex items-center gap-1 text-[11px] font-bold text-teal-700 dark:text-teal-300">
                              <Zap className="w-3 h-3" /> قالب رسالة
                            </span>
                            <span className="block text-xs font-bold">{decodeTemplate(msg.template_name)}</span>
                          </div>
                        )}
                        {!(msg.message && TEMPLATE_LABELS[msg.message] && msg.template_name) && (
                          <p className="leading-relaxed whitespace-pre-wrap break-words">
                            {decodeTemplate(msg.message ?? undefined) || (msg.template_name ? "" : "📎 رسالة وسائط")}
                          </p>
                        )}
                        {msg.status === "failed" && (msg.error_message || msg.error_code) && (
                          <p className="mt-1 rounded-md bg-red-50 dark:bg-red-900/30 px-2 py-1 text-[11px] text-red-600 dark:text-red-300">
                            {msg.error_code ? `#${msg.error_code} ` : ""}
                            {msg.error_message}
                          </p>
                        )}
                        <span className="mt-1 flex items-center justify-end gap-1 text-[10px] text-slate-500 dark:text-slate-300 tabular-nums" title={stamp ?? undefined}>
                          {formatTime(stamp)}
                          {mine && <MetaStatusMark status={msg.status} label={msg.status_ar} />}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {selectedVisitor && phoneSettingId && (
            <form
              className="flex items-end gap-2 p-3 border-t border-slate-100 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/40"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <textarea
                rows={1}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => {
                  // Enter sends, Shift+Enter adds a new line (legacy behaviour)
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder="اكتب رسالة..."
                className="flex-1 min-h-11 max-h-32 resize-y rounded-xl px-4 py-2.5 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 ring-primary focus:border-transparent"
              />
              <button
                type="submit"
                disabled={sendMutation.isPending || !newMessage.trim()}
                title="إرسال"
                className="w-11 h-11 rounded-full bg-[#00a884] hover:bg-[#008f72] text-white flex items-center justify-center shadow transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0"
              >
                {sendMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5 -scale-x-100" />}
              </button>
            </form>
          )}
        </div>

        {/* ── 3. Guest details (legacy "متابعة حالة الزائر") ───────────────── */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-4 flex flex-col gap-4 lg:h-[620px] overflow-y-auto">
          {!selectedVisitor ? (
            <div className="m-auto text-center text-slate-400 space-y-2">
              <UserRound className="w-10 h-10 mx-auto opacity-40" />
              <p className="text-sm">اختر مدعواً لعرض بياناته</p>
            </div>
          ) : (
            <>
              <div className="text-center pb-4 border-b border-slate-100 dark:border-slate-700">
                <div className="flex justify-center mb-3">
                  <Avatar name={selectedVisitor.name} size="lg" />
                </div>
                <p className="font-bold text-slate-800 dark:text-white">{selectedVisitor.name || "---"}</p>
                <p className="text-sm text-slate-500 mt-1 tabular-nums" dir="ltr">{selectedVisitor.mobile || "---"}</p>
              </div>

              <div className="space-y-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700 p-4">
                <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200 pb-2 border-b border-slate-200/70 dark:border-slate-700">
                  متابعة حالة الزائر
                </h4>
                <DetailRow icon={<QrCode className="w-4 h-4" />} label="تسجيل الدخول (QR)">
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-md text-xs text-white",
                      hasAttended(selectedVisitor) ? "bg-emerald-500" : "bg-slate-400"
                    )}
                  >
                    {hasAttended(selectedVisitor) ? "حضر" : "لم يحضر"}
                  </span>
                </DetailRow>
                <DetailRow icon={<Users className="w-4 h-4" />} label="عدد المرافقين">
                  {selectedVisitor.users_count ?? 0}
                </DetailRow>
                <DetailRow icon={<Clock className="w-4 h-4" />} label="وقت الحضور">
                  <span className="text-xs tabular-nums" dir="ltr">{formatDateTime(selectedVisitor.scan_at?.[0])}</span>
                </DetailRow>
              </div>

              {(qrUrl || qrCode) && (
                <div className="flex flex-col items-center gap-2 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700 p-4">
                  <span className="text-sm font-bold text-slate-600 dark:text-slate-300">رمز الاستجابة السريعة (QR)</span>
                  {qrUrl && (
                    <a href={qrUrl} target="_blank" rel="noopener noreferrer" title="فتح QR">
                      <img src={qrUrl} alt="QR Code" className="w-32 h-32 rounded-lg bg-white p-2 border border-slate-200 object-contain" />
                    </a>
                  )}
                  {qrCode && (
                    <span className="font-bold tracking-widest text-slate-900 dark:text-slate-100 bg-slate-200 dark:bg-slate-700 px-3 py-1 rounded-lg break-all text-center" dir="ltr">
                      {qrCode}
                    </span>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
