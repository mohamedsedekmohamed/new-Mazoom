"use client";

import React from "react";
import Link from "next/link";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { Download, FileText, Navigation } from "lucide-react";
import { ENV } from "@/constants/env";
import { GUESTS_KEYS, guestsService } from "@/services/guests.service";
import type { QrDetailsReply, QrDetailsResponse } from "@/types";
import { cn, resolveMediaUrl, safeExternalUrl } from "@/utils/helpers";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { GuestLinkNotFound, Ornament, PAPER, bandStyle } from "@/components/guest/guestOrnament";

// ---- Data helpers (exported for tests) ----

export const toCount = (v: unknown) => Number.parseInt(String(v ?? ""), 10) || 0;

/** Absolute media URL, or "" when missing or the backend's "/img/no-image.png" stand-in */
export function usableMedia(path?: string | null): string {
  const url = resolveMediaUrl(path, ENV.API_BASE_URL);
  return url && !url.endsWith("/img/no-image.png") ? url : "";
}

export function replyText(reply: QrDetailsReply | undefined): string {
  if (!reply) return "";
  if (typeof reply === "string") return reply.trim();
  if (Array.isArray(reply)) return reply[0]?.message?.trim() ?? "";
  return reply.message?.trim() ?? "";
}

export type GuestAnswer = "pending" | "accepted" | "refused";
export function guestAnswer(d: QrDetailsResponse): GuestAnswer {
  const action = d.accept_event?.action;
  if (action === "refuse_event" || d.apologize_messages?.message) return "refused";
  if (action === "accept_event" || toCount(d.event_user?.accept_count) > 0) return "accepted";
  return "pending";
}

export function mapUrl(lat: unknown, long: unknown): string {
  const la = Number(lat);
  const lo = Number(long);
  if (!lat || !long || !Number.isFinite(la) || !Number.isFinite(lo)) return "";
  return `https://www.google.com/maps/search/?api=1&query=${la},${lo}`;
}

const ANSWER_UI: Record<GuestAnswer, { label: string; classes: string }> = {
  pending: { label: "بانتظار ردك", classes: "bg-amber-50 text-amber-800" },
  accepted: { label: "تم تأكيد الحضور", classes: "bg-emerald-50 text-emerald-800" },
  refused: { label: "اعتذرت عن الحضور", classes: "bg-rose-50 text-rose-700" },
};

/** Above this many seats the dots would wrap into a wall, so only the numbers are shown */
const MAX_SEAT_DOTS = 12;

// ---- Visual pieces ----

/** The tear line of a ticket: a dashed rule with a notch bitten out of each edge */
const Perforation: React.FC = () => (
  <div aria-hidden className="relative h-6">
    <span className="absolute -start-3 top-0 h-6 w-6 rounded-full" style={{ background: PAPER }} />
    <span className="absolute -end-3 top-0 h-6 w-6 rounded-full" style={{ background: PAPER }} />
    <span className="absolute inset-x-6 top-1/2 border-t-2 border-dashed border-[#b08d57]/40" />
  </div>
);

const Field: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div>
    <dt className="text-xs text-[#52716b]">{label}</dt>
    <dd className="mt-0.5 text-2xl font-extrabold tabular-nums">{value}</dd>
  </div>
);

const MessageQuote: React.FC<{ label: string; text: string; reply?: string; tone: "gold" | "rose" }> = ({ label, text, reply, tone }) => (
  <figure className={cn("border-s-2 ps-4", tone === "gold" ? "border-[#b08d57]" : "border-rose-300")}>
    <figcaption className="text-xs text-[#52716b]">{label}</figcaption>
    <blockquote className="mt-1 whitespace-pre-wrap break-words leading-loose">{text}</blockquote>
    {reply && (
      <p className="mt-3 rounded-xl bg-white px-4 py-3 text-sm leading-relaxed">
        <span className="font-bold">رد صاحب المناسبة: </span>
        {reply}
      </p>
    )}
  </figure>
);

const rowLink =
  "flex items-center gap-3 py-4 font-bold text-[#162d2c] hover:text-[#52716b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#52716b] rounded-sm";

// ---- Page ----

export const EventDetailsView: React.FC<{ code: string }> = ({ code }) => {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: GUESTS_KEYS.qrDetails(code),
    queryFn: () => guestsService.getQrDetails(code),
    // Entries are counted at the door, so coming back to the page shows the latest numbers
    refetchOnWindowFocus: true,
  });

  if (isLoading) return <LoadingSpinner fullScreen text="جاري فتح بطاقتك..." />;
  const notFound = isError ? axios.isAxiosError(error) && error.response?.status === 404 : !data?.event_user;
  if (notFound) return <GuestLinkNotFound message="لا توجد دعوة بهذا الرابط. افتح الرابط كما وصلك في رسالة الدعوة." />;
  if (isError || !data?.event_user) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4" style={{ background: PAPER }} dir="rtl">
        <ErrorFallback error={error} onRetry={() => void refetch()} />
      </div>
    );
  }

  const guest = data.event_user;
  const event = guest.event ?? {};
  const allowed = toCount(guest.users_count);
  const confirmed = toCount(guest.accept_count);
  const entered = toCount(guest.scan_count);
  const table = toCount(guest.suit_num);
  const answer = ANSWER_UI[guestAnswer(data)];
  const isPending = guestAnswer(data) === "pending";

  const qr = usableMedia(data.qr_link);
  const image = usableMedia(event.file);
  const video = usableMedia(event.video);
  const pdf = safeExternalUrl(usableMedia(event.pdf));
  const map = mapUrl(event.lat, event.long);

  const congratulation = data.yes_receive_congratulation?.message?.trim() ?? "";
  const congratulationReply = replyText(data.yes_reply_congratulation) || replyText(data.yes_receive_congratulation?.reply);
  const apology = data.apologize_messages?.message?.trim() ?? "";
  const apologyReply = replyText(data.apologize_messages?.reply);
  const voicePath = typeof data.event_voice === "string" ? data.event_voice : data.event_voice?.voice || data.event_voice?.file;
  const voice = usableMedia(voicePath);
  const hasMessages = Boolean(congratulation || apology || voice);

  return (
    <main dir="rtl" className="min-h-screen pb-16 text-[#162d2c]" style={{ background: PAPER }}>
      <header
        className="bg-[#162d2c] px-6 pb-28 pt-12 text-center text-white"
        style={bandStyle}
      >
        <Ornament />
        <p className="mx-auto mt-6 max-w-lg text-[1.2rem] font-bold leading-[2.1] text-balance sm:text-[1.45rem]">
          {event.title?.trim() || "دعوة خاصة"}
        </p>
        <Ornament className="mt-6" />
      </header>

      <div className="mx-auto -mt-20 max-w-md space-y-8 px-4">
        {/* The pass */}
        <section aria-label="بطاقة الدخول" className="overflow-hidden rounded-[28px] bg-white shadow-[0_28px_60px_-30px_rgba(22,45,44,0.6)]">
          <div className="px-6 pb-6 pt-8 text-center">
            {guest.name && <p className="text-sm text-[#52716b]">ضيفنا الكريم</p>}
            <h1 className="mt-1 text-[1.7rem] font-extrabold leading-snug">{guest.name?.trim() || "ضيفنا الكريم"}</h1>
            {guest.mobile && (
              <p dir="ltr" className="mt-1 text-sm tabular-nums text-[#52716b]">
                +{guest.mobile.replace(/^\+/, "")}
              </p>
            )}
            <p className={cn("mt-4 inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-sm font-bold", answer.classes)}>
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
              {answer.label}
            </p>
          </div>

          <Perforation />

          <div className="grid grid-cols-[1fr_auto]">
            <dl className="grid grid-cols-2 gap-4 px-6 py-5">
              <Field label="العدد المسموح" value={allowed} />
              <Field label="المؤكد" value={confirmed} />
            </dl>
            <div className="flex min-w-28 flex-col items-center justify-center border-s-2 border-dashed border-[#b08d57]/40 px-6 py-5 text-center">
              <span className="text-xs text-[#52716b]">الطاولة</span>
              {table ? (
                <span className="mt-1 text-5xl font-black leading-none tabular-nums">{table}</span>
              ) : (
                <span aria-hidden className="mt-3 h-1 w-6 rounded-full bg-[#162d2c]/20" />
              )}
              {!table && <span className="mt-1.5 text-[11px] text-[#52716b]">لم تُحدد بعد</span>}
            </div>
          </div>

          <div className="border-t border-[#162d2c]/[0.06] px-6 py-5">
            <p className="flex items-baseline justify-between text-sm">
              <span className="font-bold">الدخول</span>
              <span className="tabular-nums text-[#52716b]">
                دخل {entered} من {allowed}
              </span>
            </p>
            {allowed > 0 && allowed <= MAX_SEAT_DOTS && (
              <ol aria-hidden className="mt-3 flex flex-wrap gap-2">
                {Array.from({ length: allowed }, (_, i) => (
                  <li
                    key={i}
                    className={cn(
                      "h-3.5 w-3.5 rounded-full",
                      i < entered ? "bg-[#b08d57]" : "border-2 border-[#162d2c]/15"
                    )}
                  />
                ))}
              </ol>
            )}
          </div>

          {qr && (
            <>
              <Perforation />
              <div className="px-6 pb-7 pt-4 text-center">
                <img src={qr} alt="رمز الدخول" className="mx-auto h-48 w-48 rounded-2xl border border-[#162d2c]/10 bg-white p-2" />
                <p className="mt-3 text-sm text-[#52716b]">اعرض الرمز على باب القاعة</p>
                <a
                  href={qr}
                  download={`qr-${code}.png`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#162d2c]/15 px-4 py-2 text-sm font-bold hover:bg-[#f6f8f7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#52716b]"
                >
                  <Download className="h-4 w-4" /> تحميل الرمز
                </a>
              </div>
            </>
          )}
        </section>

        {(data.show_btns_status || map || pdf) && (
          <nav aria-label="روابط الدعوة" className="space-y-3">
            {data.show_btns_status && (
              <Link
                href={`/event-login/${encodeURIComponent(code)}`}
                className="block rounded-2xl bg-[#162d2c] py-4 text-center font-bold text-white hover:bg-[#52716b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#52716b]"
              >
                {isPending ? "الرد على الدعوة" : "فتح الدعوة"}
              </Link>
            )}
            {(map || pdf) && (
              <div className="divide-y divide-[#162d2c]/[0.08] border-y border-[#162d2c]/[0.08]">
                {map && (
                  <a href={map} target="_blank" rel="noreferrer" className={rowLink}>
                    <Navigation className="h-5 w-5 text-[#b08d57]" /> الاتجاهات إلى مكان المناسبة
                  </a>
                )}
                {pdf && (
                  <a href={pdf} target="_blank" rel="noreferrer" className={rowLink}>
                    <FileText className="h-5 w-5 text-[#b08d57]" /> فتح الدعوة بصيغة PDF
                  </a>
                )}
              </div>
            )}
          </nav>
        )}

        {(image || video) && (
          <section aria-label="بطاقة الدعوة" className="space-y-3">
            {video ? (
              <video controls preload="metadata" src={video} poster={image || undefined} className="w-full rounded-2xl bg-black" />
            ) : (
              <img src={image} alt={event.title?.trim() || "بطاقة الدعوة"} className="w-full rounded-2xl border border-[#b08d57]/30" />
            )}
          </section>
        )}

        {hasMessages && (
          <section aria-labelledby="guest-messages" className="space-y-6">
            <h2 id="guest-messages" className="text-lg font-extrabold">
              رسائلك
            </h2>
            {congratulation && <MessageQuote label="تهنئتك" text={congratulation} reply={congratulationReply} tone="gold" />}
            {apology && <MessageQuote label="اعتذارك" text={apology} reply={apologyReply} tone="rose" />}
            {voice && (
              <div>
                <p className="mb-2 text-xs text-[#52716b]">تهنئتك الصوتية</p>
                <audio controls preload="metadata" src={voice} className="w-full" />
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
};
