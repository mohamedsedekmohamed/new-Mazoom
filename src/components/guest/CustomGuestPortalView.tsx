"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Camera, MapPin, MessageCircle, Ticket } from "lucide-react";
import { ENV } from "@/constants/env";
import { GUESTS_KEYS, guestsService } from "@/services/guests.service";
import { parseApiError } from "@/utils/apiError";
import { resolveMediaUrl } from "@/utils/helpers";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { GuestVoiceRecorder } from "@/components/guest/GuestVoiceRecorder";

/**
 * Private invitation guest page (/event-login-custom/:userCode).
 * Same endpoints as old Eventlogincustom.jsx:
 *  GET  /custom_event_login/:code
 *  POST /custom_event_confirm_count/:id     { confirm_count }
 *  POST /custom_event_applogize_count/:id   { apologize }
 *  POST /custom_event_apologize_msg/:id     { msg }
 *  POST /custom_event_congratulation_msg/:id { msg }
 *  POST /custom_event_voice                 (custom_event_user_id, voice)
 */
export const CustomGuestPortalView: React.FC<{ userCode: string }> = ({ userCode }) => {
  const [selectedCount, setSelectedCount] = useState("");
  const [congratsMsg, setCongratsMsg] = useState("");
  const [refuseMsg, setRefuseMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: GUESTS_KEYS.portal(userCode, true),
    queryFn: () => guestsService.getCustomGuestPortal(userCode),
  });

  if (isLoading) return <LoadingSpinner fullScreen text="جاري فتح الدعوة..." />;
  if (isError || !data || !data.id) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fcfcfc]" dir="rtl">
        <ErrorFallback error={error} onRetry={() => void refetch()} />
      </div>
    );
  }

  const usersCount = Number(data.users_count) || 0;
  const confirmCount = Number(data.confirm_count) || 0;
  const apologizeCount = Number(data.apologize_count) || 0;
  const availableCount = Math.max(0, usersCount - (confirmCount + apologizeCount));
  const existingCongrats = data.congratulation_msg;
  const existingApology = data.apologize_msg;
  const voice = data.event_voice;
  const voiceUrl = typeof voice === "string" ? voice : voice?.voice || voice?.file || "";
  const qrUrl = data.qr ? resolveMediaUrl(data.qr, ENV.API_BASE_URL) : "";

  const run = async (fn: () => Promise<unknown>, okText: string, after?: () => void) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await fn();
      toast.success(okText);
      after?.();
      await refetch();
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const needCount = () => {
    if (!selectedCount) {
      toast.error("يرجى تحديد العدد أولاً");
      return false;
    }
    return true;
  };

  const handleConfirm = () => {
    if (needCount()) void run(() => guestsService.confirmCustomEventAttendance(data.id, selectedCount), "تم تأكيد الحضور بنجاح", () => setSelectedCount(""));
  };

  const handleApologize = () => {
    if (needCount()) void run(() => guestsService.apologizeCustomEvent(data.id, selectedCount), "تم تسجيل الاعتذار بنجاح", () => setSelectedCount(""));
  };

  const handleCongrats = () => {
    if (!congratsMsg.trim()) {
      toast.error("يرجى كتابة رسالة التهنئة");
      return;
    }
    void run(() => guestsService.sendCustomEventCongratulationMessage(data.id, congratsMsg.trim()), "تم إرسال التهنئة بنجاح", () => setCongratsMsg(""));
  };

  const handleApologyMsg = () => {
    if (!refuseMsg.trim()) {
      toast.error("يرجى كتابة رسالة الاعتذار أولاً");
      return;
    }
    void run(() => guestsService.sendCustomEventApologyMessage(data.id, refuseMsg.trim()), "تم إرسال رسالة الاعتذار بنجاح", () => setRefuseMsg(""));
  };

  const card = "bg-white rounded-3xl border border-black/[0.06] p-6 md:p-8";
  const stat = (label: string, value: React.ReactNode, color: string) => (
    <div className="rounded-2xl bg-[#f6f8f7] p-4 text-center">
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`mt-1 text-2xl font-black ${color}`}>{value}</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f8f7] py-10 px-4" dir="rtl">
      <div className="max-w-2xl mx-auto space-y-5">
        <div className={`${card} text-center`}>
          <p className="text-sm font-bold text-[#52716b]">دعوة خاصة</p>
          <h1 className="mt-2 text-3xl font-black text-gray-900">{data.name || "ضيفنا الكريم"}</h1>
          {data.mobile && (
            <p className="mt-1 font-mono text-sm text-gray-500" dir="ltr">
              {data.mobile}
            </p>
          )}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {stat("عدد المدعوين", usersCount, "text-gray-800")}
            {stat("المؤكدين", confirmCount, "text-emerald-600")}
            {stat("المعتذرين", apologizeCount, "text-rose-500")}
            {stat("رقم الطاولة", data.suit_num || 0, "text-amber-600")}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {data.map && (
            <a href={data.map} target="_blank" rel="noreferrer" className={`${card} !p-5 flex flex-col items-center gap-2 hover:border-black/15`}>
              <MapPin className="w-6 h-6 text-[#52716b]" />
              <span className="text-sm font-bold text-gray-700">موقع المناسبة</span>
            </a>
          )}
          {qrUrl && confirmCount >= 1 && (
            <a href={qrUrl} target="_blank" rel="noreferrer" className={`${card} !p-5 flex flex-col items-center gap-2 hover:border-black/15`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrUrl} alt="QR" className="w-14 h-14 object-contain" />
              <span className="text-sm font-bold text-gray-700 flex items-center gap-1">
                <Ticket className="w-4 h-4 text-amber-500" /> التذكرة
              </span>
            </a>
          )}
          {data.uu_id && (
            <Link href={`/custom-memories/${data.uu_id}`} className={`${card} !p-5 flex flex-col items-center gap-2 hover:border-black/15`}>
              <Camera className="w-6 h-6 text-[#52716b]" />
              <span className="text-sm font-bold text-gray-700">الذكريات</span>
            </Link>
          )}
          <Link href={`/custom-chat/${data.id}`} className={`${card} !p-5 flex flex-col items-center gap-2 hover:border-black/15`}>
            <MessageCircle className="w-6 h-6 text-[#52716b]" />
            <span className="text-sm font-bold text-gray-700">المحادثة</span>
          </Link>
        </div>

        <div className={card}>
          <h2 className="text-lg font-black text-gray-900">تأكيد الحضور</h2>
          {availableCount > 0 ? (
            <div className="mt-4 space-y-3">
              <label className="block text-sm text-gray-600">
                اختر العدد <span className="text-gray-400">(المتبقي: {availableCount})</span>
              </label>
              <select
                value={selectedCount}
                onChange={(e) => setSelectedCount(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-3"
              >
                <option value="">اختر العدد</option>
                {Array.from({ length: availableCount }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={handleConfirm} disabled={submitting} className="rounded-xl bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-700 disabled:opacity-60">
                  تأكيد الحضور
                </button>
                <button type="button" onClick={handleApologize} disabled={submitting} className="rounded-xl bg-rose-50 py-3 font-bold text-rose-600 hover:bg-rose-100 disabled:opacity-60">
                  اعتذار
                </button>
              </div>
            </div>
          ) : (
            usersCount > 0 && <p className="mt-3 text-sm text-gray-500">تم تسجيل الرد على جميع المدعوين.</p>
          )}
        </div>

        <div className={card}>
          <h2 className="text-lg font-black text-gray-900">رسالة تهنئة</h2>
          {existingCongrats ? (
            <p className="mt-3 rounded-2xl bg-emerald-50 p-4 text-emerald-800">&ldquo;{existingCongrats.msg}&rdquo;</p>
          ) : confirmCount >= 1 ? (
            <div className="mt-3 space-y-3">
              <textarea value={congratsMsg} onChange={(e) => setCongratsMsg(e.target.value)} rows={3} placeholder="اكتب تهنئتك..." className="w-full rounded-xl border border-gray-200 px-4 py-3" />
              <button type="button" onClick={handleCongrats} disabled={submitting} className="w-full rounded-xl bg-[#0f1f1e] py-3 font-bold text-white hover:bg-[#52716b] disabled:opacity-60">
                إرسال التهنئة
              </button>
            </div>
          ) : (
            <p className="mt-3 text-sm text-gray-500">يمكنك إرسال التهنئة بعد تأكيد الحضور.</p>
          )}
        </div>

        {(existingApology || apologizeCount >= 1) && (
          <div className={card}>
            <h2 className="text-lg font-black text-gray-900">رسالة اعتذار</h2>
            {existingApology ? (
              <p className="mt-3 rounded-2xl bg-rose-50 p-4 text-rose-800">&ldquo;{existingApology.msg}&rdquo;</p>
            ) : (
              <div className="mt-3 space-y-3">
                <textarea value={refuseMsg} onChange={(e) => setRefuseMsg(e.target.value)} rows={3} placeholder="اكتب رسالة الاعتذار..." className="w-full rounded-xl border border-gray-200 px-4 py-3" />
                <button type="button" onClick={handleApologyMsg} disabled={submitting} className="w-full rounded-xl bg-rose-600 py-3 font-bold text-white hover:bg-rose-700 disabled:opacity-60">
                  إرسال الاعتذار
                </button>
              </div>
            )}
          </div>
        )}

        <div className={card}>
          <h2 className="text-lg font-black text-gray-900">تهنئة صوتية</h2>
          <div className="mt-4">
            {voiceUrl ? (
              <audio controls className="w-full" src={resolveMediaUrl(voiceUrl, ENV.API_BASE_URL)} />
            ) : (
              <GuestVoiceRecorder eventUserId={data.id} senderName={data.name || ""} isCustom onUploaded={() => void refetch()} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
