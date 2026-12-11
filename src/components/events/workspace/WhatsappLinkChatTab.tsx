"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ENV } from "@/constants/env";
import { eventsService, type ChatListUser } from "@/services/events.service";
import { cn, resolveMediaUrl } from "@/utils/helpers";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

/**
 * Port of EventKuwait/Info/Events/KwChat.jsx ("واتساب لينك" tab).
 * GET /admin/events/:id/chat-list → user list + a WhatsApp-style timeline for the selected guest.
 * Note: the legacy page always rendered `data.actions` (returned for the default guest) whichever
 * guest was selected; that is preserved.
 */
export const WhatsappLinkChatTab: React.FC<{ eventId: string }> = ({ eventId }) => {
  const [selected, setSelected] = useState<ChatListUser | null>(null);
  const [term, setTerm] = useState("");

  const query = useQuery({
    queryKey: ["events", "chat-list", eventId],
    queryFn: () => eventsService.getEventChatList(eventId),
  });

  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />;

  const data = query.data ?? {};
  const users = (data.event_users ?? []).filter(
    (u) => u.name?.toLowerCase().includes(term.toLowerCase()) || u.mobile?.includes(term)
  );
  const user: ChatListUser | undefined = selected ?? data.event_user;
  const item = data.Item ?? {};

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr_240px] gap-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
        <div className="p-3">
          <Input placeholder="بحث عن اسم أو رقم..." value={term} onChange={(e) => setTerm(e.target.value)} />
        </div>
        <ul className="max-h-[65vh] overflow-y-auto">
          {users.map((u) => (
            <li key={u.id}>
              <button
                type="button"
                onClick={() => setSelected(u)}
                className={cn(
                  "w-full text-right px-4 py-3 border-b border-slate-100 dark:border-slate-700 cursor-pointer",
                  u.id === user?.id ? "bg-slate-100 dark:bg-slate-700" : "hover:bg-slate-50 dark:hover:bg-slate-900/40"
                )}
              >
                <p className="font-bold text-sm">{u.name}</p>
                <p className="text-xs text-slate-500" dir="ltr">{u.mobile}</p>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="bg-[#efeae2] dark:bg-slate-900 rounded-2xl p-4 space-y-3 min-h-[50vh]">
        {user ? (
          <>
            <div className="max-w-[85%] rounded-2xl bg-white dark:bg-slate-800 p-3 text-sm space-y-1">
              <p className="font-bold text-blue-700">مرحباً بك {user.name}</p>
              {item.file && <img src={resolveMediaUrl(item.file, ENV.API_BASE_URL)} alt="صورة الدعوة" className="rounded-md" />}
              <p className="font-semibold">{item.title || "دعوة لحضور المناسبة"}</p>
              {item.date && <p>📆 التاريخ: {item.date} {item.time}</p>}
              {item.address && <p>📍 الموقع: {item.address}</p>}
            </div>
            {(data.actions ?? []).map((a) => {
              if (a.action === "accept_event") {
                return (
                  <div key={a.id} className="mr-auto max-w-[85%] rounded-2xl bg-[#d9fdd3] dark:bg-emerald-900/40 p-3 text-sm">
                    <p>✅ لقد قمت بقبول الدعوة لحضور المناسبة.</p>
                    {a.users_count ? <p className="text-xs">عدد الأشخاص المؤكدين: {a.users_count}</p> : null}
                  </div>
                );
              }
              if (a.msg || user.is_send_congratulation === 1) {
                return (
                  <div key={a.id} className="mr-auto max-w-[85%] rounded-2xl bg-[#d9fdd3] dark:bg-emerald-900/40 p-3 text-sm">
                    <p>💐 {a.msg || "مبارك لكم، أرسل أطيب التهاني بمناسبة حفلكم السعيد."}</p>
                  </div>
                );
              }
              return null;
            })}
            {user.qr_sent === "yes" && (
              <div className="max-w-[85%] rounded-2xl bg-white dark:bg-slate-800 p-3 text-sm">تم إرسال كود الدخول (QR) الخاص بك بنجاح.</div>
            )}
            {user.send_time && (
              <div className="max-w-[85%] rounded-2xl bg-white dark:bg-slate-800 p-3 text-sm">وقت الارسال {user.send_time}</div>
            )}
            {(user.is_delivered === "yes" || user.scan === "yes") && (
              <div className="mr-auto max-w-[85%] rounded-2xl bg-[#d9fdd3] dark:bg-emerald-900/40 p-3 text-sm">
                <p>👍 نعم، لقد استلمت كود الدخول.</p>
                {user.scan === "yes" && <p className="text-xs">✔️ تم مسح الكود وحضور المناسبة</p>}
              </div>
            )}
            {(user.congratulation_msg ?? []).map((m) => (
              <div key={m.id} className="mr-auto max-w-[85%] rounded-2xl bg-[#d9fdd3] dark:bg-emerald-900/40 p-3 text-sm">
                <p className="text-xs font-bold">رسالة التهنية</p>
                <p>💐 {m.message}</p>
              </div>
            ))}
          </>
        ) : (
          <p className="text-sm text-slate-500 text-center py-10">لا يوجد مستخدمين</p>
        )}
      </div>

      {user && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-4 space-y-2 text-sm">
          <p className="font-bold">{user.name}</p>
          <p className="text-slate-500" dir="ltr">{user.mobile}</p>
          <p>تم الإرسال: <b>{user.is_sent === "yes" ? "نعم" : "لا"}</b></p>
          <p>تم الاستلام: <b>{user.is_delivered === "yes" ? "نعم" : "لا"}</b></p>
          <p>تم إرسال QR: <b>{user.qr_sent === "yes" ? "نعم" : "لا"}</b></p>
          <p>تم الحضور: <b>{user.scan === "yes" ? "نعم" : "لا"}</b></p>
        </div>
      )}
    </div>
  );
};
