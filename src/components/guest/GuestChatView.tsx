"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Aperture, ArrowRight, Calendar, Clock, ImagePlus, MapPin, MessageCircle, Send, X } from "lucide-react";
import { ENV } from "@/constants/env";
import { useFileUpload } from "@/hooks/useFileUpload";
import { getEcho } from "@/lib/echo";
import {
  GUEST_CHAT_IMAGE_LIMIT,
  GUEST_PAGE_KEYS,
  eventImageUrl,
  guestPagesService,
  isFromEventOwner,
  translateGuestApiError,
} from "@/services/guestPages.service";
import { parseApiError } from "@/utils/apiError";
import { cn, resolveMediaUrl } from "@/utils/helpers";
import { formatGuestDay, formatGuestTime } from "@/components/guest/guestFormat";
import { Button } from "@/components/ui/Button";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

interface GuestChatViewProps {
  /** The guest's code from the invitation link */
  eventCode: string;
  isCustom?: boolean;
}

const IMAGE_TYPES = ["image/"];

export const GuestChatView: React.FC<GuestChatViewProps> = ({ eventCode, isCustom = false }) => {
  const router = useRouter();
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const { file, previewUrl, selectFile, clearFile } = useFileUpload({ maxSizeMB: 10, acceptedMimePrefixes: IMAGE_TYPES });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: GUEST_PAGE_KEYS.chat(eventCode, isCustom),
    queryFn: () => guestPagesService.getChat(eventCode, isCustom),
    // Fallback while the realtime socket is unavailable; paused when the tab is hidden
    refetchInterval: 20_000,
    refetchOnWindowFocus: true,
  });

  const messages = (data?.chat ?? []).filter((m) => !m.voice);
  const event = data?.event;
  const guestName = data?.event_user?.name || data?.custom_event_user?.name || "";
  const eventUserId = data?.event_user_id ?? data?.event_user?.id;
  // Private invitations are addressed by the code itself; events by event_user_id from the response
  const senderId = isCustom ? eventCode : eventUserId;
  const guestImagesSent = messages.filter((m) => !isFromEventOwner(m) && m.image).length;
  const canAttach = isCustom || guestImagesSent < GUEST_CHAT_IMAGE_LIMIT;

  // Realtime: the backend broadcasts new messages on the public channel chat.{event_user_id} as "chat_event"
  useEffect(() => {
    if (isCustom || !eventUserId) return;
    const channelName = `chat.${eventUserId}`;
    let active = true;
    let leave: (() => void) | undefined;
    getEcho()
      .then((echo) => {
        if (!active) return;
        echo.channel(channelName).listen(".chat_event", () => void refetch());
        leave = () => echo.leave(channelName);
      })
      .catch(() => undefined); // polling keeps the chat fresh
    return () => {
      active = false;
      leave?.();
    };
  }, [eventUserId, isCustom, refetch]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  const send = useMutation({
    mutationFn: (payload: { msg?: string; image: File | null }) =>
      guestPagesService.sendChatMessage({ isCustom, userId: senderId ?? "", ...payload }),
    onSuccess: () => {
      setText("");
      clearFile();
      void refetch();
    },
    onError: (err) => toast.error(translateGuestApiError(parseApiError(err, "تعذر إرسال الرسالة").message)),
  });

  const submit = () => {
    const msg = text.trim();
    if ((!msg && !file) || send.isPending) return;
    if (!senderId) {
      toast.error("تعذر تحديد بيانات المدعو، أعد فتح رابط الدعوة");
      return;
    }
    send.mutate({ msg: msg || undefined, image: file });
  };

  if (isLoading) return <LoadingSpinner fullScreen text="جاري تحميل المحادثة..." />;
  if (isError) return <ErrorFallback error={error} onRetry={() => void refetch()} />;

  const cover = eventImageUrl(event);
  // Private invitations open the chat with the guest id (not the invitation code), so go back to where they came from
  const backHref = isCustom ? null : `/event-login/${eventCode}`;

  return (
    <div className="min-h-screen bg-[#f6f8f7] flex flex-col" dir="rtl">
      <header className="sticky top-0 z-10 bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          {backHref ? (
            <Link href={backHref} aria-label="رجوع للدعوة" className="p-2 -mr-2 rounded-full text-gray-500 hover:bg-gray-100">
              <ArrowRight className="w-5 h-5" />
            </Link>
          ) : (
            <button type="button" onClick={() => router.back()} aria-label="رجوع" className="p-2 -mr-2 rounded-full text-gray-500 hover:bg-gray-100 cursor-pointer">
              <ArrowRight className="w-5 h-5" />
            </button>
          )}
          <div className="w-11 h-11 rounded-full overflow-hidden bg-gray-100 flex items-center justify-center shrink-0">
            {cover ? <img src={cover} alt="" className="w-full h-full object-cover" /> : <Aperture className="w-5 h-5 text-gray-400" />}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-bold text-[#162d2c] truncate">{event?.title || event?.name || "محادثة الحفل"}</h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-gray-500">
              {guestName && <span className="text-gray-700">أهلاً، {guestName}</span>}
              {event?.date && (
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> {event.date}
                </span>
              )}
              {event?.time && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {formatGuestTime(event.time)}
                </span>
              )}
              {event?.address && (
                <span className="flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3" /> {event.address}
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-4 space-y-2">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-20 text-gray-400">
            <MessageCircle className="w-12 h-12 mb-3" strokeWidth={1.5} />
            <p className="font-medium text-gray-600">لا توجد رسائل بعد</p>
            <p className="text-xs mt-1">ابدأ المحادثة مع صاحب المناسبة</p>
          </div>
        ) : (
          messages.map((m, i) => {
            const fromOwner = isFromEventOwner(m);
            const image = resolveMediaUrl(m.image, ENV.API_BASE_URL);
            const showDay = Boolean(m.date) && m.date !== messages[i - 1]?.date;
            return (
              <React.Fragment key={m.id}>
                {showDay && (
                  <div className="text-center py-2">
                    <span className="inline-block rounded-full bg-white border border-gray-100 px-3 py-1 text-[11px] text-gray-500 shadow-sm">
                      {formatGuestDay(m.date)}
                    </span>
                  </div>
                )}
                {/* RTL: the guest's own messages on the right (start), the event owner's on the left */}
                <div className={cn("flex", fromOwner ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm",
                      fromOwner ? "bg-white text-gray-800 border border-gray-100 rounded-tl-sm" : "bg-[#52716b] text-white rounded-tr-sm"
                    )}
                  >
                    {fromOwner && <p className="text-[11px] font-bold text-[#52716b] mb-0.5">صاحب المناسبة</p>}
                    {image && (
                      <a href={image} target="_blank" rel="noopener noreferrer">
                        <img src={image} alt="صورة مرفقة" className="max-h-60 rounded-xl mb-1.5 object-cover" />
                      </a>
                    )}
                    {m.msg && <p className="whitespace-pre-wrap break-words leading-relaxed">{m.msg}</p>}
                    {m.time && (
                      <p className={cn("mt-1 text-[10px]", fromOwner ? "text-gray-400" : "text-white/70")}>{formatGuestTime(m.time)}</p>
                    )}
                  </div>
                </div>
              </React.Fragment>
            );
          })
        )}
        <div ref={endRef} />
      </main>

      <footer className="sticky bottom-0 bg-white border-t border-gray-100">
        <div className="max-w-2xl mx-auto px-3 py-3 space-y-2">
          {previewUrl && (
            <div className="flex items-center gap-3">
              <img src={previewUrl} alt="الصورة المختارة" className="w-14 h-14 rounded-lg object-cover border" />
              <button type="button" onClick={clearFile} className="text-red-500 text-xs font-bold flex items-center gap-1 cursor-pointer">
                <X className="w-4 h-4" /> إزالة
              </button>
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
            className="flex items-end gap-2"
          >
            <label
              title={canAttach ? "إرفاق صورة" : `وصلت للحد الأقصى للصور (${GUEST_CHAT_IMAGE_LIMIT})`}
              className={cn(
                "p-2.5 rounded-xl shrink-0",
                canAttach && !file ? "bg-gray-100 text-gray-600 hover:bg-gray-200 cursor-pointer" : "bg-gray-50 text-gray-300 cursor-not-allowed"
              )}
            >
              <ImagePlus className="w-5 h-5" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={!canAttach || Boolean(file)}
                onChange={(e) => {
                  selectFile(e.target.files?.[0] ?? null);
                  e.target.value = "";
                }}
              />
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
              rows={1}
              placeholder="اكتب رسالتك..."
              className="flex-1 resize-none px-4 py-2.5 rounded-xl border border-gray-200 text-sm max-h-32 focus:outline-none focus:ring-2 focus:ring-[#52716b]"
            />
            <Button
              type="submit"
              isLoading={send.isPending}
              disabled={!text.trim() && !file}
              className="bg-[#52716b] hover:bg-[#3f5752] shrink-0"
              leftIcon={<Send className="w-4 h-4" />}
            >
              إرسال
            </Button>
          </form>
          {!isCustom && (
            <p className="text-[10px] text-gray-400">
              يمكنك إرسال {GUEST_CHAT_IMAGE_LIMIT} صور كحد أقصى في المحادثة ({guestImagesSent}/{GUEST_CHAT_IMAGE_LIMIT})
            </p>
          )}
        </div>
      </footer>
    </div>
  );
};
