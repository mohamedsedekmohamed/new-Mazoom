"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Image as ImageIcon, MessageSquare } from "lucide-react";
import { ENV } from "@/constants/env";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks/usePagination";
import { eventsService } from "@/services/events.service";
import { GUESTS_KEYS, guestsService } from "@/services/guests.service";
import type { EventUserItem } from "@/types";
import { cn, resolveMediaUrl } from "@/utils/helpers";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";

type GuestRow = EventUserItem & { confirm_count?: number; apologize_count?: number };
type MemoryItem = { id: number; image?: string | null; file?: string | null };

const isGuestSent = (v: unknown) => v === true || v === 1 || v === "1" || v === "yes";

/**
 * Shared guest-chat tab:
 * - Events (KwChats.jsx "محادثات"): /admin/events/:id/event-visitors + POST /admin/event_user_chat + memories popup
 * - Private invitations (ChatsCustom.jsx "الدردشة"): /admin/custom_events/:id/event-visitors + /api/user/chat/custom_msgs/:id
 */
export const GuestChatsTab: React.FC<{ eventId: string; isCustom?: boolean }> = ({
  eventId,
  isCustom = false,
}) => {
  const { page, setPage, search, setSearch } = usePagination(1);
  const debounced = useDebounce(search, 350);
  const [chatUser, setChatUser] = useState<GuestRow | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [memoriesFor, setMemoriesFor] = useState<GuestRow | null>(null);

  const listQuery = useQuery({
    queryKey: GUESTS_KEYS.visitors(eventId, page, debounced, isCustom),
    queryFn: () => guestsService.getEventVisitors(eventId, page, debounced, isCustom),
  });

  const chatQuery = useQuery({
    queryKey: ["guest-chat", isCustom, chatUser?.id],
    queryFn: () => eventsService.getGuestChat(chatUser!.id, isCustom),
    enabled: Boolean(chatUser),
  });

  // KwChats.jsx only: POST /admin/event_user_memory?event_user_id=
  const memoriesQuery = useQuery({
    queryKey: ["guest-memories", memoriesFor?.id],
    queryFn: () => guestsService.getEventUserMemories(memoriesFor!.id),
    enabled: Boolean(memoriesFor) && !isCustom,
  });

  const columns: ColumnDef<GuestRow>[] = [
    { header: "اسم المدعو", accessorKey: "name" },
    { header: "رقم الهاتف", render: (r) => <span dir="ltr">{r.mobile}</span> },
    { header: "رقم الكرسي", render: (r) => (r.suit_num == 0 ? "0" : r.suit_num ?? "-") },
    ...(!isCustom
      ? [
          { header: "عدد الزوار", render: (r: GuestRow) => r.users_count ?? 0 },
          { header: "تذكير", render: (r: GuestRow) => (r.remember ? "نعم" : "لا") },
        ]
      : []),
    {
      header: "الحالة",
      render: (r) => (
        <div className="flex flex-wrap gap-1 text-xs">
          <span className={cn("px-2 py-0.5 rounded font-bold", r.scan === "yes" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500")}>
            {r.scan === "yes" ? "تم الحضور" : "لم يتم الحضور"}
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700">العدد: {r.users_count ?? 0}</span>
          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">تأكيد: {r.confirm_count ?? 0}</span>
          <span className="px-2 py-0.5 rounded bg-red-50 text-red-600">اعتذار: {r.apologize_count ?? 0}</span>
        </div>
      ),
    },
    {
      header: "الأدوات",
      render: (r) => (
        <div className="flex gap-1.5">
          <button
            type="button"
            title="عرض المحادثات"
            onClick={() => setChatUser(r)}
            className="p-2 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
          </button>
          {!isCustom && (
            <button
              type="button"
              title="الذكريات"
              onClick={() => setMemoriesFor(r)}
              className="p-2 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-500 hover:text-white cursor-pointer"
            >
              <ImageIcon className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="max-w-sm">
        <Input placeholder="بحث بالاسم أو الجوال..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {listQuery.isError ? (
        <ErrorFallback error={listQuery.error} onRetry={() => void listQuery.refetch()} />
      ) : (
        <DataTable
          data={(listQuery.data?.data ?? []) as GuestRow[]}
          columns={columns}
          meta={listQuery.data?.meta}
          onPageChange={setPage}
          isLoading={listQuery.isLoading}
          keyExtractor={(r) => r.id}
        />
      )}

      <Modal isOpen={Boolean(chatUser)} onClose={() => setChatUser(null)} title={`محادثة ${chatUser?.name ?? ""}`} maxWidthClass="max-w-lg">
        {chatQuery.isLoading ? (
          <p className="text-sm text-slate-400 text-center py-6">جاري التحميل...</p>
        ) : (chatQuery.data?.length ?? 0) === 0 ? (
          <p className="text-sm text-slate-400 text-center py-6">لا توجد رسائل</p>
        ) : (
          <div className="space-y-2 max-h-[60vh] overflow-y-auto">
            {chatQuery.data!.map((m) => {
              const mine = isGuestSent(m.user_sent);
              return (
                <div key={m.id} className={cn("flex", mine ? "justify-start" : "justify-end")}>
                  <div className={cn("max-w-[80%] rounded-2xl px-3 py-2 text-sm", mine ? "bg-slate-100 dark:bg-slate-700" : "bg-primary text-white")}>
                    {m.image && (
                      <img
                        src={resolveMediaUrl(m.image, ENV.API_BASE_URL)}
                        alt="chat"
                        className="rounded-lg mb-1 max-h-48 cursor-pointer"
                        onClick={() => setPreview(resolveMediaUrl(m.image!, ENV.API_BASE_URL))}
                      />
                    )}
                    {m.msg && <p className="whitespace-pre-wrap">{m.msg}</p>}
                    <p className="text-[10px] opacity-70 mt-1">{[m.date, m.time].filter(Boolean).join(" ")}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Modal>

      <Modal isOpen={Boolean(memoriesFor)} onClose={() => setMemoriesFor(null)} title={`ذكريات ${memoriesFor?.name ?? ""}`} maxWidthClass="max-w-3xl">
        {memoriesQuery.isLoading ? (
          <p className="text-sm text-slate-400 text-center py-6">جاري التحميل...</p>
        ) : (memoriesQuery.data?.length ?? 0) === 0 ? (
          <p className="text-sm text-slate-400 text-center py-6">لا توجد ذكريات</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {(memoriesQuery.data as MemoryItem[]).map((m) => {
              const src = m.image || m.file;
              return src ? (
                <img
                  key={m.id}
                  src={resolveMediaUrl(src, ENV.API_BASE_URL)}
                  alt="memory"
                  className="rounded-xl object-cover w-full h-40 cursor-pointer"
                  onClick={() => setPreview(resolveMediaUrl(src, ENV.API_BASE_URL))}
                />
              ) : null;
            })}
          </div>
        )}
      </Modal>

      <Modal isOpen={Boolean(preview)} onClose={() => setPreview(null)} title="معاينة" maxWidthClass="max-w-2xl">
        {preview && <img src={preview} alt="preview" className="w-full max-h-[75vh] object-contain rounded-xl" />}
      </Modal>
    </div>
  );
};
