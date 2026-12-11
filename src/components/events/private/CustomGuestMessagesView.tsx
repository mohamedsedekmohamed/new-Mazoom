"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { CheckSquare, Square, Trash2 } from "lucide-react";
import { CUSTOM_EVENTS_KEYS, customEventsService } from "@/services/customEvents.service";
import { parseApiError } from "@/utils/apiError";
import { cn } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

/**
 * Port of Report/Congratulation.jsx and Report/Apologize.jsx.
 * GET /admin/custom_events/{kind}_msg/:id → messages · DELETE delete_{kind}_msg { items: [{id}] }
 */
export const CustomGuestMessagesView: React.FC<{
  eventId: string;
  kind: "congratulation" | "apologize";
}> = ({ eventId, kind }) => {
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const query = useQuery({
    queryKey: CUSTOM_EVENTS_KEYS.messages(kind, eventId),
    queryFn: () => customEventsService.getGuestMessages(kind, eventId),
  });
  const messages = query.data ?? [];

  const deleteMutation = useMutation({
    // Legacy code fired the DELETE without awaiting it before refetching; here we await it.
    mutationFn: () => customEventsService.deleteGuestMessages(kind, selectedIds),
    onSuccess: () => {
      toast.success("تم حذف الرسائل بنجاح");
      setSelectedIds([]);
      setConfirmOpen(false);
      void queryClient.invalidateQueries({ queryKey: CUSTOM_EVENTS_KEYS.messages(kind, eventId) });
    },
    onError: (err) => toast.error(parseApiError(err, "حدث خطأ أثناء الحذف").message),
  });

  const toggle = (id: number) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const allSelected = messages.length > 0 && selectedIds.length === messages.length;

  if (query.isLoading) return <LoadingSpinner />;
  if (query.isError) return <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setSelectedIds(allSelected ? [] : messages.map((m) => m.id))}
          className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
          disabled={messages.length === 0}
        >
          {allSelected ? <CheckSquare className="w-4 h-4 text-primary" /> : <Square className="w-4 h-4" />}
          تحديد الكل ({messages.length})
        </button>
        <Button
          variant="danger"
          leftIcon={<Trash2 className="w-4 h-4" />}
          onClick={() => {
            if (selectedIds.length === 0) {
              toast.error("اختر رسالة واحدة على الأقل");
              return;
            }
            setConfirmOpen(true);
          }}
        >
          حذف المحدد ({selectedIds.length})
        </Button>
      </div>

      {messages.length === 0 ? (
        <EmptyState title="لا توجد رسائل" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {messages.map((m) => {
            const selected = selectedIds.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => toggle(m.id)}
                className={cn(
                  "text-right rounded-2xl border p-4 space-y-2 transition-all cursor-pointer",
                  selected
                    ? "border-primary bg-primary/5"
                    : "border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold">{m.name || m.user?.name || "-"}</span>
                  {selected ? <CheckSquare className="w-4 h-4 text-primary" /> : <Square className="w-4 h-4 text-slate-300" />}
                </div>
                <p className="text-xs text-slate-500" dir="ltr">{m.mobile || m.user?.mobile || "-"}</p>
                <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap">{m.msg || "-"}</p>
              </button>
            );
          })}
        </div>
      )}

      <DeleteModal
        isOpen={confirmOpen}
        message={`هل تريد حذف ${selectedIds.length} رسالة؟`}
        isDeleting={deleteMutation.isPending}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
};
