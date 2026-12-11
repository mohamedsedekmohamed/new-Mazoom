"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { eventsService } from "@/services/events.service";
import { mediaService } from "@/services/media.service";
import { GUESTS_KEYS, guestsService } from "@/services/guests.service";
import type { EventUserItem } from "@/types";
import { cn } from "@/utils/helpers";
import { Select } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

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

export const WhatsappMetaTab: React.FC<{ eventId: string; isCustom?: boolean }> = ({
  eventId,
  isCustom = false,
}) => {
  const [phoneSettingId, setPhoneSettingId] = useState("");
  const [selectedVisitor, setSelectedVisitor] = useState<EventUserItem | null>(null);

  const phonesQuery = useQuery({
    queryKey: ["whatsapp-meta", "phones"],
    queryFn: eventsService.getEventFormLists,
  });

  const visitorsQuery = useQuery({
    queryKey: GUESTS_KEYS.visitors(eventId, 1, "", isCustom),
    queryFn: () => guestsService.getEventVisitors(eventId, 1, "", isCustom),
  });

  const chatQuery = useQuery({
    queryKey: ["watts-chat", selectedVisitor?.mobile, phoneSettingId],
    queryFn: () =>
      mediaService.getWattsChat({
        phone: selectedVisitor!.mobile,
        phone_numer_id: phoneSettingId,
      }),
    enabled: Boolean(selectedVisitor?.mobile && phoneSettingId),
  });

  const visitors = visitorsQuery.data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-4">
        <Select
          label="رقم الإرسال (Phone Number ID)"
          value={phoneSettingId}
          onChange={(e) => setPhoneSettingId(e.target.value)}
          placeholder="اختر رقم الواتساب لعرض المحادثة..."
          options={(phonesQuery.data?.phones ?? []).map((p) => ({
            label: `${p.country_name || ""} (${p.phone_numer_id || ""})`,
            value: p.phone_numer_id || String(p.id),
          }))}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-[420px]">
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-3 space-y-2 max-h-[500px] overflow-y-auto">
          <h3 className="text-sm font-bold px-2 py-1 text-slate-700 dark:text-slate-200">
            قائمة المدعوين ({visitors.length})
          </h3>
          {visitors.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setSelectedVisitor(v)}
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
        </div>

        <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 flex flex-col">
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
                    msg.direction === "out"
                      ? "bg-primary text-white mr-auto"
                      : "bg-slate-100 dark:bg-slate-900/60 ml-auto"
                  )}
                >
                  <p>{decodeTemplate(msg.message || msg.text)}</p>
                  {msg.created_at && (
                    <span className="text-[10px] opacity-70 block mt-1">{msg.created_at}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
