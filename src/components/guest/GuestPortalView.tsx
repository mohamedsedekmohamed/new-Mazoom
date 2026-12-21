"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  BadgeCheck,
  Calendar,
  Camera,
  CheckCircle2,
  Download,
  MapPin,
  MessageCircle,
  MessageSquareQuote,
  Send,
  User,
  XCircle,
} from "lucide-react";
import { ENV } from "@/constants/env";
import { GUESTS_KEYS, guestsService } from "@/services/guests.service";
import { parseApiError } from "@/utils/apiError";
import { cn, resolveMediaUrl } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { GuestVoiceRecorder } from "@/components/guest/GuestVoiceRecorder";

/** event_user.status → label, as on the old invitation page */
const STATUS: Record<string, { label: string; classes: string }> = {
  hold: { label: "انتظار القبول", classes: "bg-amber-50 text-amber-700 border-amber-200" },
  attend: { label: "تم تأكيد الحضور", classes: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  "not-attend": { label: "اعتذار", classes: "bg-rose-50 text-rose-700 border-rose-200" },
};
const UNKNOWN_STATUS = { label: "غير محدد", classes: "bg-gray-50 text-gray-700 border-gray-200" };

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
  const [selectedCount, setSelectedCount] = useState<string>("");
  const [showRefuseInput, setShowRefuseInput] = useState(false);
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
  // Same rules as the old page: users_count seats are allowed, accept_count of them are confirmed
  const maxAllowed = Number.parseInt(String(eventUser.users_count ?? ""), 10) || 0;
  const confirmedCount = Number.parseInt(String(eventUser.accept_count ?? ""), 10) || 0;
  const remainingSeats = Math.max(0, maxAllowed - confirmedCount);
  const hasAccepted = Boolean(data.accept_event);
  const status = STATUS[eventUser.status ?? ""] ?? UNKNOWN_STATUS;
  const congratulation = data.yes_receive_congratulation?.message;
  const congratulationReply = data.yes_receive_congratulation?.reply?.[0]?.message;
  const apology = data.apologize_messages;
  const apologyMessage = apology?.message;
  const apologyReply = apology?.reply?.[0]?.message;
  const seatNumber = eventUser.suit_num ?? eventUser.chair_number;

  const submit = async (
    payload: { action: "accept_event" | "refuse_event" | "yes_receive_congratulation"; users_count: number | string; msg?: string },
    okText: string,
    after: () => void
  ) => {
    if (rsvpSubmitting) return;
    setRsvpSubmitting(true);
    try {
      await guestsService.submitGuestRsvp({ event_user_id: eventUser.id, code: eventUser.code, ...payload });
      toast.success(okText);
      after();
      void refetch();
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setRsvpSubmitting(false);
    }
  };

  const handleAccept = () => {
    if (!selectedCount) {
      toast.error("يرجى تحديد عدد الأشخاص");
      return;
    }
    void submit({ action: "accept_event", users_count: selectedCount, msg: "تم قبول الدعوة" }, "تم حفظ حالة الحضور بنجاح!", () => setSelectedCount(""));
  };

  const handleRefuse = () => {
    void submit(
      { action: "refuse_event", users_count: 0, msg: refuseMsg.trim() || undefined },
      "تم إرسال اعتذارك بنجاح.",
      () => {
        setRefuseMsg("");
        setShowRefuseInput(false);
      }
    );
  };

  const handleSendCongrats = () => {
    if (!congratsMsg.trim()) {
      toast.error("يرجى كتابة رسالة التهنئة أولاً");
      return;
    }
    // Send the seats already confirmed, so a congratulation can never change the confirmed count
    void submit(
      { action: "yes_receive_congratulation", users_count: confirmedCount, msg: congratsMsg.trim() },
      "تم إرسال التهنئة بنجاح!",
      () => setCongratsMsg("")
    );
  };

  const invitationImageUrl = resolveMediaUrl(eventDetails?.file, ENV.API_BASE_URL);
  const invitationVideoUrl = resolveMediaUrl(eventDetails?.video, ENV.API_BASE_URL);
  const invitationPdfUrl = resolveMediaUrl(eventDetails?.pdf, ENV.API_BASE_URL);
  const qrUrl = resolveMediaUrl(qrRow?.qr_link || qrRow?.qr, ENV.API_BASE_URL);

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
                    {seatNumber ? (
                      <p className="text-xs text-gray-500 mt-1">رقم الطاولة / المقعد: {seatNumber}</p>
                    ) : null}
                    <p className="text-[11px] text-gray-400 mt-1">يمكنك الدخول برقم هاتفك المسجل إذا فقدت الرمز.</p>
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

            {/* Guest card: status and seats (old page §3) */}
            <div className="space-y-3 border-t border-gray-100 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 font-bold text-gray-800">
                  <User className="w-4 h-4 text-[#52716b]" /> {eventUser.name || "الضيف"}
                </p>
                <span className={cn("inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border", status.classes)}>
                  <BadgeCheck className="w-3.5 h-3.5" /> {status.label}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-gray-50 p-3 text-center">
                  <p className="text-xs text-gray-500">العدد المسموح به</p>
                  <p className="text-lg font-black text-gray-800">{maxAllowed}</p>
                </div>
                <div className="rounded-xl bg-gray-50 p-3 text-center">
                  <p className="text-xs text-gray-500">المقاعد المؤكدة</p>
                  <p className="text-lg font-black text-emerald-700">{confirmedCount}</p>
                </div>
              </div>
            </div>

            {/* Confirm or apologise (old page §5) */}
            <div className="space-y-3">
              {maxAllowed > 0 && remainingSeats > 0 && (
                <div className="space-y-2">
                  <label htmlFor="users_count" className="block text-sm font-bold text-gray-700">
                    تأكيد عدد الحضور الفعلي:
                  </label>
                  <select
                    id="users_count"
                    value={selectedCount}
                    onChange={(e) => setSelectedCount(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm bg-white"
                  >
                    <option value="" disabled>
                      اختر عدد الأشخاص...
                    </option>
                    {Array.from({ length: remainingSeats }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? "شخص" : "أشخاص"}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={rsvpSubmitting}
                    onClick={handleAccept}
                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {confirmedCount > 0 ? "تحديث عدد الحضور" : "تأكيد الحضور الآن"}
                  </button>
                </div>
              )}
              {maxAllowed > 0 && remainingSeats === 0 && (
                <p className="rounded-xl bg-emerald-50 p-3 text-center text-sm font-bold text-emerald-700">
                  تم تأكيد جميع المقاعد المسموح بها ({maxAllowed})
                </p>
              )}

              {!apology &&
                (showRefuseInput ? (
                  <div className="space-y-2 rounded-xl border border-rose-100 bg-rose-50/40 p-3">
                    <textarea
                      value={refuseMsg}
                      onChange={(e) => setRefuseMsg(e.target.value)}
                      rows={3}
                      placeholder="اكتب رسالتك هنا... (اختياري)"
                      className="w-full p-3 rounded-xl border border-gray-200 text-sm bg-white"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={rsvpSubmitting}
                        onClick={handleRefuse}
                        className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm disabled:opacity-60 cursor-pointer"
                      >
                        تأكيد الاعتذار
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowRefuseInput(false)}
                        className="py-2.5 rounded-xl bg-white border border-gray-200 text-gray-700 font-bold text-sm cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowRefuseInput(true)}
                    className="w-full py-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    اعتذار عن الحضور
                  </button>
                ))}
            </div>

            {/* Messages already sent and the host's replies (old page §6) */}
            {(congratulation || apologyMessage) && (
              <div className="space-y-3">
                {congratulation && (
                  <div className="rounded-xl bg-gray-50 p-4">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-gray-500 mb-1">
                      <MessageSquareQuote className="w-3.5 h-3.5" /> رسالة التهنئة المرسلة:
                    </p>
                    <p className="text-sm text-gray-800">«{congratulation}»</p>
                  </div>
                )}
                {congratulation && congratulationReply && (
                  <div className="rounded-xl bg-emerald-50 p-4">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 mb-1">
                      <User className="w-3.5 h-3.5" /> رد صاحب الدعوة:
                    </p>
                    <p className="text-sm text-emerald-950">«{congratulationReply}»</p>
                  </div>
                )}
                {apologyMessage && (
                  <div className="rounded-xl bg-gray-50 p-4">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-gray-500 mb-1">
                      <MessageSquareQuote className="w-3.5 h-3.5" /> رسالة الاعتذار المرسلة:
                    </p>
                    <p className="text-sm text-gray-800">«{apologyMessage}»</p>
                  </div>
                )}
                {apologyMessage && apologyReply && (
                  <div className="rounded-xl bg-amber-50 p-4">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-amber-700 mb-1">
                      <User className="w-3.5 h-3.5" /> رد صاحب الدعوة على الاعتذار:
                    </p>
                    <p className="text-sm text-amber-950">«{apologyReply}»</p>
                  </div>
                )}
              </div>
            )}

            {/* After accepting: congratulation (once), voice greeting, memories and chat (old page §1, §7, §8) */}
            {hasAccepted && (
              <>
                {!congratulation && (
                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-gray-700">إرسال تهنئة أو أمنية خاصة لصاحب المناسبة:</label>
                    <textarea
                      value={congratsMsg}
                      onChange={(e) => setCongratsMsg(e.target.value)}
                      rows={3}
                      placeholder="اكتب تهنئتك هنا..."
                      className="w-full p-3 rounded-xl border border-gray-200 text-sm"
                    />
                    <Button
                      type="button"
                      isLoading={rsvpSubmitting}
                      onClick={handleSendCongrats}
                      className="w-full bg-[#52716b] hover:bg-[#3f5752]"
                      leftIcon={<Send className="w-4 h-4" />}
                    >
                      إرسال التهنئة
                    </Button>
                  </div>
                )}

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
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
