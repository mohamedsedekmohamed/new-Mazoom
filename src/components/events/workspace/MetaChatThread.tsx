"use client";

import React from "react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCheck,
  Clock,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  MousePointerClick,
  Phone,
  RefreshCw,
  Reply,
  Video,
  Zap,
} from "lucide-react";
import type {
  MetaChatConversation,
  MetaChatMessage,
  MetaChatSummary,
  MetaMessageTicks,
  MetaTemplateDetails,
} from "@/services/media.service";
import { cn, safeExternalUrl } from "@/utils/helpers";

/** Our own names for the system templates (legacy KwWhatsapp.jsx) */
export const TEMPLATE_LABELS: Record<string, string> = {
  wedding_data_v1_ar: "تم وصل الدعوة",
  wedding_data_v2_ar: "تم استلام الكود",
  wedding_data_v_ar__10: "تم إرسال الكود بعد التحديث",
  wedding_data_v12_ar: "نص رسالة الاعتذار",
  send_congratulation_ar_new: "رد رسالة التهنئة",
  car_msg5__: "نص الرد على رسالة التهنئة من الموبايل",
  wedding_data_v7_ar: "تم إرسال موقع المناسبة",
  wedding_data_v3_ar: "نعم / لا",
};

export function decodeTemplate(text?: string | null) {
  if (!text) return "";
  return TEMPLATE_LABELS[text] ?? text.replace(/flow_(\d+)/gi, "قبل عدد دعوات $1");
}

const isMine = (m: MetaChatMessage) => m.is_sent_by_me === true || Number(m.is_sent_by_me) === 1 || m.direction === "outgoing";

/** The backend's `ticks`; worked out from the status for messages that don't carry it */
export function resolveTicks(m: MetaChatMessage): MetaMessageTicks {
  if (m.ticks) return m.ticks;
  if (!isMine(m)) return "none";
  if (m.is_failed || m.status === "failed") return "error";
  if (m.is_read || m.status === "read") return "double_blue";
  if (m.is_delivered || m.status === "delivered") return "double_gray";
  if (m.is_sent || m.status === "sent") return "single";
  if (m.status === "pending") return "clock";
  return "none";
}

const TICK_LABELS: Record<MetaMessageTicks, string> = {
  none: "",
  clock: "قيد الإرسال",
  single: "تم الإرسال",
  double_gray: "تم التسليم",
  double_blue: "تمت القراءة",
  error: "فشل الإرسال",
};

function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value.includes("T") || value.endsWith("Z") ? value : value.replace(" ", "T"));
  return Number.isNaN(d.getTime()) ? null : d;
}

const twelveHour = (d: Date) => {
  const h = d.getHours();
  return `${String(h % 12 || 12).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")} ${h < 12 ? "ص" : "م"}`;
};

/** "08:10 PM" → "08:10 م"; falls back to created_at */
export function messageTime(m: MetaChatMessage): string {
  if (m.time_formatted) return m.time_formatted.replace(/\s*AM$/i, " ص").replace(/\s*PM$/i, " م");
  const d = parseDate(m.created_at);
  return d ? twelveHour(d) : "";
}

const stampText = (value?: string | null) => {
  const d = parseDate(value);
  if (!d) return value ?? "";
  const date = d.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" });
  return `${date}، ${twelveHour(d)}`;
};

const localKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** "اليوم" / "أمس" / "السبت، 26 ديسمبر 2026" */
export function dayLabel(dateKey: string, now = new Date()): string {
  if (!dateKey) return "";
  const today = localKey(now);
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (dateKey === today) return "اليوم";
  if (dateKey === localKey(y)) return "أمس";
  const [yy, mm, dd] = dateKey.split("-").map(Number);
  if (!yy || !mm || !dd) return dateKey;
  return new Date(yy, mm - 1, dd).toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

/** Consecutive messages of the same day, in the order the API sent them */
export function groupByDay(messages: MetaChatMessage[]): Array<{ key: string; items: MetaChatMessage[] }> {
  const groups: Array<{ key: string; items: MetaChatMessage[] }> = [];
  for (const m of messages) {
    const key = m.date_key || m.created_at?.slice(0, 10) || "";
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(m);
    else groups.push({ key, items: [m] });
  }
  return groups;
}

/** The tick, with the status and its times on hover or tap */
const TickMark: React.FC<{ msg: MetaChatMessage }> = ({ msg }) => {
  const ticks = resolveTicks(msg);
  if (ticks === "none") return null;
  const label = msg.status_ar || TICK_LABELS[ticks];
  const icon =
    ticks === "clock" ? (
      <Clock className="h-3.5 w-3.5 text-slate-400" />
    ) : ticks === "single" ? (
      <Check className="h-3.5 w-3.5 text-slate-400" />
    ) : ticks === "double_gray" ? (
      <CheckCheck className="h-3.5 w-3.5 text-slate-400" />
    ) : ticks === "double_blue" ? (
      <CheckCheck className="h-3.5 w-3.5 text-[#53bdeb]" />
    ) : (
      <AlertCircle className="h-3.5 w-3.5 text-red-500" />
    );
  const times = [
    { label: "أُرسلت", value: msg.sent_at },
    { label: "وصلت", value: msg.delivered_at },
    { label: "قُرئت", value: msg.read_at },
    { label: "فشلت", value: msg.failed_at },
  ].filter((t) => t.value);

  return (
    <span className="group/tick relative inline-flex">
      <button type="button" aria-label={label} className="inline-flex rounded cursor-pointer focus:outline-none focus-visible:ring-2 ring-primary">
        {icon}
      </button>
      <span
        role="tooltip"
        className="invisible opacity-0 group-hover/tick:visible group-hover/tick:opacity-100 group-focus-within/tick:visible group-focus-within/tick:opacity-100 transition-opacity absolute bottom-full end-0 z-20 mb-1.5 w-max min-w-36 rounded-lg bg-slate-900 px-3 py-2 text-start text-[11px] leading-5 text-white shadow-lg"
      >
        <span className="block font-bold">{label}</span>
        {times.map((t) => (
          <span key={t.label} className="flex justify-between gap-3 text-white/80">
            <span>{t.label}</span>
            <span className="tabular-nums">{stampText(t.value)}</span>
          </span>
        ))}
      </span>
    </span>
  );
};

const CATEGORY_LABELS: Record<string, string> = { UTILITY: "خدمية", MARKETING: "تسويقية", AUTHENTICATION: "مصادقة" };
const languageLabel = (l?: string | null) => (!l ? "" : l.startsWith("ar") ? "عربي" : l.startsWith("en") ? "إنجليزي" : l);

const HEADER_MEDIA: Record<string, { label: string; icon: React.ReactNode }> = {
  image: { label: "صورة", icon: <ImageIcon className="h-3.5 w-3.5" /> },
  video: { label: "فيديو", icon: <Video className="h-3.5 w-3.5" /> },
  document: { label: "مستند", icon: <FileText className="h-3.5 w-3.5" /> },
};

/** A sent template the way the guest saw it: header, filled-in text, footer and buttons */
const TemplateCard: React.FC<{ msg: MetaChatMessage; details: MetaTemplateDetails | null }> = ({ msg, details }) => {
  const name = details?.name || msg.template_name || "";
  const header = details?.header;
  const media = header?.type ? HEADER_MEDIA[header.type.toLowerCase()] : undefined;
  const body = details?.rendered_body || details?.body || (msg.message && msg.message !== name ? decodeTemplate(msg.message) : "");
  const buttons = (details?.buttons ?? []).filter((b) => b?.text);
  const category = details?.category ? CATEGORY_LABELS[details.category.toUpperCase()] ?? details.category : "";
  const language = languageLabel(details?.language);

  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center gap-1 rounded-md border-s-2 border-teal-500 bg-black/5 px-2 py-1 dark:bg-white/10">
        <Zap className="h-3 w-3 text-teal-700 dark:text-teal-300" />
        <span className="text-[11px] font-bold text-teal-700 dark:text-teal-300" title={name}>
          قالب: {decodeTemplate(name) || "رسالة قالب"}
        </span>
        {[category, language].filter(Boolean).map((c) => (
          <span key={c} className="rounded bg-white/70 px-1.5 text-[10px] text-slate-600 dark:bg-slate-900/40 dark:text-slate-300">
            {c}
          </span>
        ))}
      </div>
      {header?.text ? (
        <p className="mb-1 font-bold">{header.text}</p>
      ) : media ? (
        <span className="mb-1.5 inline-flex items-center gap-1 rounded-md bg-black/5 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
          {media.icon}
          {media.label}
        </span>
      ) : null}
      {body && (
        <p dir="auto" className="text-start leading-relaxed whitespace-pre-line break-words">
          {body}
        </p>
      )}
      {details?.footer && (
        <p dir="auto" className="mt-1 text-start text-[11px] text-slate-500 dark:text-slate-400">
          {details.footer}
        </p>
      )}
      {buttons.length > 0 && (
        <div className="-mx-3 mt-2 divide-y divide-black/10 border-t border-black/10 dark:divide-white/10 dark:border-white/10">
          {buttons.map((b, i) => {
            const link = b.url ? safeExternalUrl(b.url) : "";
            const icon = b.url ? <ExternalLink className="h-3.5 w-3.5" /> : b.phone_number ? <Phone className="h-3.5 w-3.5" /> : <Reply className="h-3.5 w-3.5" />;
            const cls = "flex items-center justify-center gap-1.5 py-1.5 text-[13px] font-semibold text-sky-600 dark:text-sky-400";
            return link ? (
              <a key={i} href={link} target="_blank" rel="noopener noreferrer" className={cn(cls, "hover:underline")}>
                {icon}
                {b.text}
              </a>
            ) : (
              <div key={i} className={cls} title={b.phone_number ?? undefined}>
                {icon}
                {b.text}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const Bubble: React.FC<{ msg: MetaChatMessage }> = ({ msg }) => {
  const mine = isMine(msg);
  const ticks = resolveTicks(msg);
  const isTemplate = msg.message_type === "template" || Boolean(msg.template_details) || Boolean(msg.template_name);
  const failed = msg.is_failed || ticks === "error" || msg.status === "failed";
  const isButtonReply = !mine && (msg.message_type === "button" || msg.message_type === "interactive");

  return (
    <div className={cn("flex", mine ? "justify-start" : "justify-end")}>
      <div
        className={cn(
          "relative max-w-[80%] rounded-xl px-3 py-2 text-sm shadow-sm",
          mine
            ? "rounded-tr-none bg-[#d9fdd3] text-slate-800 dark:bg-[#005c4b] dark:text-slate-100"
            : "rounded-tl-none bg-white text-slate-800 dark:bg-slate-700 dark:text-slate-100"
        )}
      >
        {isTemplate ? (
          <TemplateCard msg={msg} details={msg.template_details ?? null} />
        ) : (
          <>
            {isButtonReply && (
              <span className="mb-1 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-300">
                <MousePointerClick className="h-3 w-3" /> ضغط على زر
              </span>
            )}
            <p dir="auto" className="text-start leading-relaxed whitespace-pre-wrap break-words">
              {decodeTemplate(msg.message) || "📎 رسالة وسائط"}
            </p>
          </>
        )}
        {failed && (
          <p className="mt-1.5 flex items-start gap-1 rounded-md bg-red-50 px-2 py-1 text-[11px] text-red-600 dark:bg-red-900/30 dark:text-red-300">
            <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
            <span>
              {msg.error_code ? <b className="tabular-nums">#{msg.error_code} </b> : null}
              <span dir="auto">{msg.error_message || msg.status_ar || "فشل الإرسال"}</span>
            </span>
          </p>
        )}
        <span className="mt-1 flex items-center justify-end gap-1 text-[10px] text-slate-500 tabular-nums dark:text-slate-300">
          {messageTime(msg)}
          {mine && <TickMark msg={msg} />}
        </span>
      </div>
    </div>
  );
};

/** Messages grouped by day, WhatsApp style */
export const MetaChatThread: React.FC<{ messages: MetaChatMessage[] }> = ({ messages }) => (
  <div className="space-y-2">
    {groupByDay(messages).map((g, gi) => (
      <section key={`${g.key}-${gi}`} aria-label={dayLabel(g.key) || undefined} className="space-y-2">
        {g.key && (
          <div className="flex justify-center py-1">
            <span className="rounded-lg bg-white/90 px-3 py-1 text-[11px] font-semibold text-slate-600 shadow-sm dark:bg-slate-800/90 dark:text-slate-300">
              {dayLabel(g.key)}
            </span>
          </div>
        )}
        {g.items.map((m, i) => (
          <Bubble key={m.id ?? `${gi}-${i}`} msg={m} />
        ))}
      </section>
    ))}
  </div>
);

const SUMMARY_ITEMS: Array<{ key: keyof MetaChatSummary; label: string; tone?: string }> = [
  { key: "total", label: "الرسائل" },
  { key: "read", label: "مقروءة", tone: "text-sky-600 dark:text-sky-400" },
  { key: "delivered", label: "مستلمة" },
  { key: "failed", label: "فاشلة", tone: "text-red-600 dark:text-red-400" },
  { key: "templates", label: "قوالب" },
];

/** Conversation counts, the templates' sync state with Meta and the refresh button */
export const MetaChatSummaryBar: React.FC<{
  conversation: MetaChatConversation;
  refreshing: boolean;
  onRefreshTemplates: () => void;
}> = ({ conversation, refreshing, onRefreshTemplates }) => {
  const s = conversation.summary;
  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-white px-4 py-2 text-[11px] dark:border-slate-700 dark:bg-slate-800">
      {s &&
        SUMMARY_ITEMS.map((it) => (
          <span key={it.key} className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
            {it.label} <b className={cn("tabular-nums", (s[it.key] ?? 0) > 0 && it.tone)}>{s[it.key] ?? 0}</b>
          </span>
        ))}
      {conversation.displayPhoneNumber && (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
          <Phone className="h-3 w-3" />
          <span dir="ltr" className="tabular-nums">
            {conversation.displayPhoneNumber}
          </span>
        </span>
      )}
      {conversation.templatesSynced === false && (
        <span
          className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
          title={conversation.templatesSource ?? undefined}
        >
          <AlertTriangle className="h-3 w-3" />
          القوالب غير مزامنة مع ميتا
        </span>
      )}
      <button
        type="button"
        onClick={onRefreshTemplates}
        disabled={refreshing}
        className="ms-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold text-primary hover:bg-primary/10 disabled:opacity-50 cursor-pointer"
      >
        <RefreshCw className={cn("h-3 w-3", refreshing && "animate-spin")} />
        تحديث القوالب
      </button>
    </div>
  );
};
