"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  Calendar,
  Camera,
  CheckCircle2,
  Download,
  MapPin,
  MessageCircle,
  Send,
  XCircle,
} from "lucide-react";
import { ENV } from "@/constants/env";
import { GUESTS_KEYS, guestsService } from "@/services/guests.service";
import { parseApiError } from "@/utils/apiError";
import { resolveMediaUrl } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { GuestVoiceRecorder } from "@/components/guest/GuestVoiceRecorder";

interface GuestPortalViewProps {
  userCode: string;
  isCustom?: boolean;
}

export const GuestPortalView: React.FC<GuestPortalViewProps> = ({
  userCode,
  isCustom = false,
}) => {
  const searchParams = useSearchParams();
  const mediaTypeParam = searchParams.get("type");

  const [envelopeOpen, setEnvelopeOpen] = useState(false);
  const [selectedCount, setSelectedCount] = useState<string>("1");
  const [refuseMsg, setRefuseMsg] = useState("");
  const [congratsMsg, setCongratsMsg] = useState("");
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);

  useEffect(() => {
    const key = `envelope_opened_${userCode}`;
    const alreadyOpened = sessionStorage.getItem(key) === "1";
    const delay = alreadyOpened ? 0 : 1800;

    const timer = window.setTimeout(() => {
      setEnvelopeOpen(true);
      sessionStorage.setItem(key, "1");
    }, delay);
    return () => window.clearTimeout(timer);
  }, [userCode]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: GUESTS_KEYS.portal(userCode, isCustom),
    queryFn: () => guestsService.getGuestPortal(userCode, isCustom),
  });

  if (isLoading) return <LoadingSpinner fullScreen text="جاري فتح الدعوة..." />;
  if (isError || !data || !data.event_user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fcfcfc]" dir="rtl">
        <ErrorFallback error={error} onRetry={() => void refetch()} />
      </div>
    );
  }

  const eventUser = data.event_user;
  const eventDetails = eventUser.event;
  const qrRow = data.qr_row;
  const maxAllowed = Math.max(1, Number(eventUser.users_count) || 1);

  const handleRsvp = async (action: "accept_event" | "refuse_event") => {
    if (rsvpSubmitting) return;
    setRsvpSubmitting(true);
    try {
      await guestsService.submitGuestRsvp({
        event_user_id: eventUser.id,
        code: eventUser.code,
        action,
        users_count: action === "accept_event" ? selectedCount : 0,
        msg:
          action === "accept_event"
            ? "تم قبول الدعوة"
            : refuseMsg.trim() || undefined,
      });
      toast.success(
        action === "accept_event" ? "تم تأكيد حضورك بنجاح!" : "تم إرسال اعتذارك بنجاح."
      );
      void refetch();
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setRsvpSubmitting(false);
    }
  };

  const handleSendCongrats = async () => {
    if (!congratsMsg.trim() || rsvpSubmitting) {
      toast.error("يرجى كتابة رسالة التهنئة أولاً");
      return;
    }
    setRsvpSubmitting(true);
    try {
      await guestsService.submitGuestRsvp({
        event_user_id: eventUser.id,
        code: eventUser.code,
        action: "yes_receive_congratulation",
        users_count: selectedCount,
        msg: congratsMsg.trim(),
      });
      toast.success("تم إرسال التهنئة بنجاح!");
      setCongratsMsg("");
      void refetch();
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setRsvpSubmitting(false);
    }
  };

  const invitationImageUrl = resolveMediaUrl(eventDetails?.file, ENV.API_BASE_URL);
  const invitationVideoUrl = resolveMediaUrl(eventDetails?.video, ENV.API_BASE_URL);
  const invitationPdfUrl = resolveMediaUrl(eventDetails?.pdf, ENV.API_BASE_URL);
  const qrUrl = resolveMediaUrl(qrRow?.qr, ENV.API_BASE_URL);

  return (
    <div className="min-h-screen bg-[#f6f8f7] py-10 px-4" dir="rtl">
      <div className="max-w-3xl mx-auto space-y-6">
        {!envelopeOpen ? (
          <div
            onClick={() => {
              sessionStorage.setItem(`envelope_opened_${userCode}`, "1");
              setEnvelopeOpen(true);
            }}
            className="bg-gradient-to-br from-[#162d2c] to-[#52716b] text-white rounded-3xl p-12 text-center shadow-2xl cursor-pointer space-y-4"
          >
            <p className="text-sm uppercase tracking-widest text-emerald-200">دعوة خاصة</p>
            <h1 className="text-3xl font-black">{eventDetails?.title || "دعوة معزوم"}</h1>
            <p className="text-emerald-100">اضغط لفتح بطاقة الدعوة</p>
          </div>
        ) : (
          <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden p-6 md:p-8 space-y-6">
            <div className="text-center space-y-2 border-b border-gray-100 pb-5">
              {eventUser.name && (
                <p className="text-sm font-bold text-[#52716b]">
                  ضيفنا الكريم: {eventUser.name}
                </p>
              )}
              <h1 className="text-2xl md:text-3xl font-black text-gray-900">
                {eventDetails?.title || "تفاصيل المناسبة"}
              </h1>
              <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-gray-600 pt-1">
                {eventDetails?.date && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-4 h-4 text-[#52716b]" />
                    {eventDetails.date} {eventDetails.time ? `• ${eventDetails.time}` : ""}
                  </span>
                )}
                {eventDetails?.address && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-4 h-4 text-[#52716b]" />
                    {eventDetails.address}
                  </span>
                )}
              </div>
            </div>

            {mediaTypeParam === "video" && invitationVideoUrl ? (
              <video src={invitationVideoUrl} controls className="w-full rounded-2xl max-h-[520px]" />
            ) : mediaTypeParam === "pdf" && invitationPdfUrl ? (
              <iframe
                src={invitationPdfUrl}
                className="w-full h-[520px] rounded-2xl border"
                title="Invitation PDF"
              />
            ) : invitationImageUrl ? (
              <img
                src={invitationImageUrl}
                alt={eventDetails?.title || "دعوة"}
                className="w-full rounded-2xl object-contain max-h-[600px] mx-auto"
              />
            ) : null}

            {qrUrl && (
              <div className="bg-gray-50 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 border border-gray-100">
                <div className="flex items-center gap-4">
                  <img
                    src={qrUrl}
                    alt="QR Pass"
                    className="w-24 h-24 rounded-xl border bg-white p-1"
                  />
                  <div>
                    <p className="font-bold text-gray-800">بطاقة الدخول الإلكترونية (QR)</p>
                    {eventUser.chair_number && (
                      <p className="text-xs text-gray-500 mt-1">
                        رقم الطاولة / المقعد: {eventUser.chair_number}
                      </p>
                    )}
                  </div>
                </div>
                <a
                  href={qrUrl}
                  download={`qr-${userCode}.png`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#52716b] text-white text-xs font-bold hover:bg-[#3f5752]"
                >
                  <Download className="w-4 h-4" />
                  تحميل QR
                </a>
              </div>
            )}

            {eventDetails?.lat && eventDetails?.long && (
              <a
                href={`https://maps.google.com/?q=${eventDetails.lat},${eventDetails.long}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-blue-50 text-blue-700 font-bold text-sm hover:bg-blue-100 transition-colors"
              >
                <MapPin className="w-4 h-4" />
                عرض موقع المناسبة على الخريطة
              </a>
            )}

            {/* RSVP Controls */}
            <div className="space-y-4 border-t border-gray-100 pt-5">
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-sm font-bold text-gray-700">عدد الحضور:</label>
                <select
                  value={selectedCount}
                  onChange={(e) => setSelectedCount(e.target.value)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-sm bg-white"
                >
                  {Array.from({ length: maxAllowed }, (_, idx) => idx + 1).map((num) => (
                    <option key={num} value={num}>
                      {num}
                    </option>
                  ))}
                </select>
              </div>

              <input
                type="text"
                value={refuseMsg}
                onChange={(e) => setRefuseMsg(e.target.value)}
                placeholder="سبب الاعتذار (اختياري عند الاعتذار)..."
                className="w-full p-3 rounded-xl border border-gray-200 text-sm"
              />

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={rsvpSubmitting}
                  onClick={() => handleRsvp("accept_event")}
                  className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  تأكيد الحضور
                </button>
                <button
                  type="button"
                  disabled={rsvpSubmitting}
                  onClick={() => handleRsvp("refuse_event")}
                  className="py-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  الاعتذار عن الحضور
                </button>
              </div>

              {/* Congratulation Text */}
              <div className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={congratsMsg}
                  onChange={(e) => setCongratsMsg(e.target.value)}
                  placeholder="أرسل رسالة تهنئة مكتوبة..."
                  className="flex-1 p-3 rounded-xl border border-gray-200 text-sm"
                />
                <Button
                  type="button"
                  isLoading={rsvpSubmitting}
                  onClick={handleSendCongrats}
                  className="bg-[#52716b] hover:bg-[#3f5752]"
                  leftIcon={<Send className="w-4 h-4" />}
                >
                  إرسال تهنئة
                </Button>
              </div>
            </div>

            <GuestVoiceRecorder
              eventUserId={eventUser.id}
              senderName={eventUser.name || ""}
              isCustom={isCustom}
              onUploaded={() => void refetch()}
            />

            <div className="grid grid-cols-2 gap-3 pt-2">
              <Link
                href={isCustom ? `/custom-memories/${userCode}` : `/memories/${userCode}`}
                className="py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-sm flex items-center justify-center gap-2"
              >
                <Camera className="w-4 h-4 text-[#52716b]" />
                ذكريات الحفل
              </Link>
              <Link
                href={isCustom ? `/custom-chat/${userCode}` : `/chat/${userCode}`}
                className="py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-sm flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4 text-[#52716b]" />
                محادثة الحفل
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
