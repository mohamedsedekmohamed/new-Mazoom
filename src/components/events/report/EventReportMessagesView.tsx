"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Trash2 } from "lucide-react";
import { ENV } from "@/constants/env";
import { useAuth } from "@/context/AuthContext";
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

/**
 * Legacy CradRouteItems/Congratulationsmessages.jsx & Apologymessages.jsx:
 * message cards with checkboxes; delete = GET /admin/delete-event-messages/:id/{congratulation|event_message}.
 */
export const EventReportMessagesView: React.FC<{ eventId: string; kind: EventMessageKind }> = ({ eventId, kind }) => {
  const { role } = useAuth();
  const canDelete = role !== "scan_employee";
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
          {items.map((m) => (
            <div
              key={m.id}
              className={cn(
                "rounded-2xl border p-4 bg-white dark:bg-slate-800 space-y-2",
                selectedIds.includes(m.id) ? "border-primary ring-1 ring-primary" : "border-slate-100 dark:border-slate-700"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold">{m.name || "-"}</p>
                  <p className="text-xs text-slate-500" dir="ltr">{m.mobile}</p>
                </div>
                {canDelete && <input type="checkbox" checked={selectedIds.includes(m.id)} onChange={() => toggle(m.id)} />}
              </div>
              <p className="text-sm whitespace-pre-wrap">{m.message}</p>
              {(m.reply ?? []).map((r) => (
                <div key={r.id} className="text-xs rounded-lg bg-slate-50 dark:bg-slate-900/50 p-2">
                  <b>{r.name}:</b> {r.message}
                </div>
              ))}
              <p className="text-[11px] text-slate-400">{m.created_at?.replace("T", " ").split(".")[0]}</p>
            </div>
          ))}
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
  const { role } = useAuth();
  const canDelete = role !== "scan_employee";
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
          {items.map((v) => {
            const src = v.voice_url || v.voice;
            return (
              <div key={v.id} className="rounded-2xl border border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold">{v.event_user?.name || "غير محدد"}</p>
                    <p className="text-xs text-slate-500" dir="ltr">{v.event_user?.mobile}</p>
                  </div>
                  {canDelete && (
                    <button type="button" title="حذف" onClick={() => setDeleteId(v.id)} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                {src ? <audio controls src={resolveMediaUrl(src, ENV.API_BASE_URL)} className="w-full" /> : <p className="text-xs text-slate-400">لا يوجد ملف صوتي</p>}
                <p className="text-[11px] text-slate-400">{v.created_at?.replace("T", " ").split(".")[0]}</p>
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
