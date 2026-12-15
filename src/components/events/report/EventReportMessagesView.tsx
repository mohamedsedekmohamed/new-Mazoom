"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { CalendarDays, Clock, CornerDownLeft, Trash2 } from "lucide-react";
import { ENV } from "@/constants/env";
import { useDebounce } from "@/hooks/useDebounce";
import { eventReportsService, type EventMessageKind } from "@/services/eventReports.service";
import { parseApiError } from "@/utils/apiError";
import { cn, resolveMediaUrl } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

const Pager: React.FC<{ page: number; last: number; onChange: (p: number) => void }> = ({ page, last, onChange }) =>
  last > 1 ? (
    <div className="flex items-center justify-center gap-2">
      <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>السابق</Button>
      <span className="text-sm">{page} / {last}</span>
      <Button size="sm" variant="outline" disabled={page >= last} onClick={() => onChange(page + 1)}>التالي</Button>
    </div>
  ) : null;

/** Row number across pages: (page - 1) × page size + position. Page size comes from the API's per_page. */
function rowNumber(meta: { current_page?: unknown; per_page?: unknown } | undefined, page: number, index: number, pageCount: number) {
  const current = Number(meta?.current_page) || page;
  const perPage = Number(meta?.per_page) || pageCount || 1;
  return (current - 1) * perPage + index + 1;
}

/** "2026-07-16T09:39:02.000000Z" / "2026-07-16 09:39:02" → { date: "2026-07-16", time: "09:39" } */
function splitDateTime(value?: string | null): { date: string; time: string } | null {
  if (!value) return null;
  const [date = "", rest = ""] = value.replace("T", " ").split(" ");
  const time = rest.split(".")[0]?.slice(0, 5) ?? "";
  return date ? { date, time } : null;
}

const NumberBadge: React.FC<{ n: number }> = ({ n }) => (
  <span className="inline-flex items-center justify-center min-w-7 h-7 px-1.5 rounded-lg bg-primary/10 text-primary text-xs font-extrabold tabular-nums shrink-0">
    {n}
  </span>
);

const CardFooterDate: React.FC<{ value?: string | null }> = ({ value }) => {
  const dt = splitDateTime(value);
  if (!dt) return null;
  return (
    <div className="flex items-center gap-3 pt-3 mt-auto border-t border-slate-100 dark:border-slate-700/60 text-[11px] text-slate-400 tabular-nums">
      <span className="inline-flex items-center gap-1" dir="ltr">
        <CalendarDays className="w-3.5 h-3.5" />
        {dt.date}
      </span>
      {dt.time && (
        <span className="inline-flex items-center gap-1" dir="ltr">
          <Clock className="w-3.5 h-3.5" />
          {dt.time}
        </span>
      )}
    </div>
  );
};

/**
 * Legacy CradRouteItems/Congratulationsmessages.jsx & Apologymessages.jsx:
 * message cards with checkboxes; delete = GET /admin/delete-event-messages/:id/{congratulation|event_message}.
 */
export const EventReportMessagesView: React.FC<{ eventId: string; kind: EventMessageKind }> = ({ eventId, kind }) => {
  const canDelete = true; // legacy message/voice pages had no role checks
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 400);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const query = useQuery({
    queryKey: ["event-reports", kind, eventId, page, debounced],
    queryFn: () => eventReportsService.getMessages(kind, eventId, page, debounced),
  });
  const items = query.data?.data ?? [];

  const del = useMutation({
    mutationFn: () => eventReportsService.deleteMessages(kind, selectedIds),
    onSuccess: () => {
      toast.success("تم حذف العناصر المختارة بنجاح");
      setSelectedIds([]);
      setConfirmOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["event-reports", kind, eventId] });
    },
    onError: (err) => toast.error(parseApiError(err, "حدث خطأ أثناء حذف بعض العناصر").message),
  });

  const allSelected = items.length > 0 && items.every((m) => selectedIds.includes(m.id));
  const toggle = (id: number) => setSelectedIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-72">
          <Input placeholder="بحث بالاسم..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        {canDelete && items.length > 0 && (
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={allSelected} onChange={() => setSelectedIds(allSelected ? [] : items.map((m) => m.id))} />
            تحديد الكل
          </label>
        )}
        {canDelete && selectedIds.length > 0 && (
          <Button size="sm" variant="danger" leftIcon={<Trash2 className="w-4 h-4" />} onClick={() => setConfirmOpen(true)}>
            حذف المحدد ({selectedIds.length})
          </Button>
        )}
      </div>

      {query.isLoading ? (
        <LoadingSpinner />
      ) : query.isError ? (
        <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState title="لا توجد رسائل" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((m, i) => {
            const selected = selectedIds.includes(m.id);
            return (
              <div
                key={m.id}
                className={cn(
                  "flex flex-col rounded-2xl border p-4 bg-white dark:bg-slate-800 shadow-sm transition-all hover:shadow-md",
                  selected ? "border-primary ring-1 ring-primary bg-primary/5" : "border-slate-100 dark:border-slate-700"
                )}
              >
                <div className="flex items-start gap-3">
                  <NumberBadge n={rowNumber(query.data?.meta, page, i, items.length)} />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-800 dark:text-white truncate" title={m.name || undefined}>{m.name || "-"}</p>
                    {m.mobile && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums text-right" dir="ltr">{m.mobile}</p>
                    )}
                  </div>
                  {canDelete && (
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggle(m.id)}
                      aria-label={`تحديد رسالة ${m.name ?? ""}`}
                      className="mt-1 w-4 h-4 rounded accent-[var(--color-primary)] cursor-pointer shrink-0"
                    />
                  )}
                </div>

                <p className="mt-3 text-sm leading-relaxed whitespace-pre-wrap break-words rounded-xl bg-slate-50 dark:bg-slate-900/50 border-s-4 border-primary/40 px-3 py-2.5 text-slate-700 dark:text-slate-200">
                  {m.message || "-"}
                </p>

                {(m.reply ?? []).length > 0 && (
                  <div className="mt-2 space-y-1.5 ps-4">
                    {(m.reply ?? []).map((r) => (
                      <div key={r.id} className="flex items-start gap-1.5 text-xs rounded-lg bg-primary/5 px-2.5 py-2 text-slate-600 dark:text-slate-300">
                        <CornerDownLeft className="w-3.5 h-3.5 mt-0.5 text-primary shrink-0" />
                        <p className="break-words"><b className="text-slate-700 dark:text-slate-200">{r.name}:</b> {r.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex flex-1 flex-col justify-end">
                  <CardFooterDate value={m.created_at} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pager page={page} last={query.data?.meta?.last_page ?? 1} onChange={setPage} />

      <DeleteModal
        isOpen={confirmOpen}
        message={`هل تريد حذف ${selectedIds.length} رسالة؟`}
        isDeleting={del.isPending}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => del.mutate()}
      />
    </div>
  );
};

/** Legacy CradRouteItems/Congratulationvoice.jsx (events): audio list + delete */
export const EventReportVoicesView: React.FC<{ eventId: string; hostUserId?: string }> = ({ eventId, hostUserId }) => {
  const canDelete = true; // legacy message/voice pages had no role checks
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const query = useQuery({
    queryKey: ["event-reports", "voices", eventId, hostUserId ?? "", page],
    queryFn: () => eventReportsService.getVoices(eventId, page, hostUserId),
  });
  const items = query.data?.data ?? [];

  const del = useMutation({
    mutationFn: (id: number) => eventReportsService.deleteVoice(id),
    onSuccess: () => {
      toast.success("تم حذف الرسالة الصوتية");
      setDeleteId(null);
      void queryClient.invalidateQueries({ queryKey: ["event-reports", "voices", eventId] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />;

  return (
    <div className="space-y-4">
      {items.length === 0 ? (
        <EmptyState title="لا توجد رسائل صوتية" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((v, i) => {
            const src = v.voice_url || v.voice;
            return (
              <div key={v.id} className="flex flex-col rounded-2xl border border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-3 shadow-sm transition-all hover:shadow-md">
                <div className="flex items-start gap-3">
                  <NumberBadge n={rowNumber(query.data?.meta, page, i, items.length)} />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-800 dark:text-white truncate">{v.event_user?.name || "غير محدد"}</p>
                    {v.event_user?.mobile && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums text-right" dir="ltr">{v.event_user.mobile}</p>
                    )}
                  </div>
                  {canDelete && (
                    <button type="button" title="حذف" onClick={() => setDeleteId(v.id)} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                {src ? <audio controls src={resolveMediaUrl(src, ENV.API_BASE_URL)} className="w-full" /> : <p className="text-xs text-slate-400">لا يوجد ملف صوتي</p>}
                <CardFooterDate value={v.created_at} />
              </div>
            );
          })}
        </div>
      )}
      <Pager page={page} last={query.data?.meta?.last_page ?? 1} onChange={setPage} />
      <DeleteModal isOpen={deleteId !== null} isDeleting={del.isPending} onClose={() => setDeleteId(null)} onConfirm={() => deleteId !== null && del.mutate(deleteId)} />
    </div>
  );
};
