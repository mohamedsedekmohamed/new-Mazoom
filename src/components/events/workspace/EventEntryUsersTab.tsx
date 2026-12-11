"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Image as ImageIcon } from "lucide-react";
import { ENV } from "@/constants/env";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks/usePagination";
import { GUESTS_KEYS, guestsService } from "@/services/guests.service";
import type { EventUserItem } from "@/types";
import { cn, resolveMediaUrl } from "@/utils/helpers";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";

type Row = EventUserItem & { accept_count?: number; is_new_sent?: number };

/**
 * Port of EventKuwait/Info/Events/KwEventUsers.jsx — the "دخول المناسبة" index tab of
 * all-event/info/:id and events/Info/:id. GET /admin/events/:id/event-users + scan history + memories.
 */
export const EventEntryUsersTab: React.FC<{ eventId: string }> = ({ eventId }) => {
  const { page, setPage, search, setSearch } = usePagination(1);
  const debounced = useDebounce(search, 350);
  const [scanRow, setScanRow] = useState<Row | null>(null);
  const [memoriesFor, setMemoriesFor] = useState<Row | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const query = useQuery({
    queryKey: GUESTS_KEYS.eventUsers(eventId, page, debounced, false),
    queryFn: () => guestsService.getEventUsers(eventId, page, debounced, false),
  });

  const memoriesQuery = useQuery({
    queryKey: ["guest-memories", memoriesFor?.id],
    queryFn: () => guestsService.getEventUserMemories(memoriesFor!.id),
    enabled: Boolean(memoriesFor),
  });

  const columns: ColumnDef<Row>[] = [
    { header: "اسم الدعوة", accessorKey: "name" },
    { header: "الهاتف", render: (r) => <span dir="ltr">{r.mobile}</span> },
    {
      header: "رقم الحضور",
      render: (r) => (
        <div className="flex flex-wrap gap-1 text-xs">
          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700">العدد: {r.users_count ?? 0}</span>
          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">تأكيد: {r.accept_count ?? 0}</span>
          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-600">مسح: {r.scan_count ?? 0}</span>
        </div>
      ),
    },
    {
      header: "حالة الحضور",
      render: (r) => (
        <span className={cn("text-xs font-bold", r.is_new_sent === 0 ? "text-slate-400" : "text-emerald-600")}>
          {r.is_new_sent === 0 ? "لم يرسل دعوه" : "أرسل دعوه"}
        </span>
      ),
    },
    {
      header: "الحالة",
      render: (r) => (
        <button
          type="button"
          onClick={() => setScanRow(r)}
          className={cn(
            "px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer",
            r.scan === "yes" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
          )}
        >
          {r.scan === "yes" ? "تم الحضور" : "لم يتم الحضور"} — عرض الحضور ({r.scan_count ?? 0})
        </button>
      ),
    },
    {
      header: "الذكريات",
      render: (r) => (
        <button
          type="button"
          onClick={() => setMemoriesFor(r)}
          className="p-2 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-500 hover:text-white cursor-pointer"
        >
          <ImageIcon className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="max-w-sm">
        <Input placeholder="بحث بالاسم أو الجوال..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {query.isError ? (
        <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <DataTable
          data={(query.data?.data ?? []) as Row[]}
          columns={columns}
          meta={query.data?.meta}
          onPageChange={setPage}
          isLoading={query.isLoading}
          keyExtractor={(r) => r.id}
        />
      )}

      <Modal isOpen={Boolean(scanRow)} onClose={() => setScanRow(null)} title={`سجل حضور ${scanRow?.name ?? ""}`} maxWidthClass="max-w-sm">
        {(scanRow?.scan_at?.length ?? 0) === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">لا يوجد سجل حضور</p>
        ) : (
          <ul className="space-y-2">
            {scanRow!.scan_at!.map((at, i) => (
              <li key={`${at}-${i}`} className="flex justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-900/50 text-sm">
                <span>#{i + 1}</span>
                <span dir="ltr">{new Date(at).toLocaleString("en-EG")}</span>
              </li>
            ))}
          </ul>
        )}
      </Modal>

      <Modal isOpen={Boolean(memoriesFor)} onClose={() => setMemoriesFor(null)} title={`ذكريات ${memoriesFor?.name ?? ""}`} maxWidthClass="max-w-3xl">
        {memoriesQuery.isLoading ? (
          <p className="text-sm text-slate-400 text-center py-6">جاري التحميل...</p>
        ) : (memoriesQuery.data?.length ?? 0) === 0 ? (
          <p className="text-sm text-slate-400 text-center py-6">لا توجد ذكريات</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {memoriesQuery.data!.map((m) => {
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
