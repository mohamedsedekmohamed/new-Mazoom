"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Mic, Trash2 } from "lucide-react";
import { ENV } from "@/constants/env";
import {
  CUSTOM_EVENTS_KEYS,
  customEventsService,
  type CustomVoiceMessage,
} from "@/services/customEvents.service";
import { parseApiError } from "@/utils/apiError";
import { resolveMediaUrl } from "@/utils/helpers";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { ErrorFallback } from "@/components/ui/ErrorFallback";

const voiceSrc = (m: CustomVoiceMessage) => {
  const raw = m.voice_url || m.voice || m.voice_path || m.file;
  return raw ? resolveMediaUrl(raw, ENV.API_BASE_URL) : "";
};

/**
 * Port of Report/CongratulatioVoice.jsx (deletable; optional host filter ?user_id)
 * and Event/CustomVoice.jsx (the "الرسائل الصوتية" tab, read-only).
 */
export const CustomVoiceMessagesView: React.FC<{
  eventId: string;
  hostUserId?: string;
  deletable?: boolean;
}> = ({ eventId, hostUserId, deletable = false }) => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const query = useQuery({
    queryKey: CUSTOM_EVENTS_KEYS.voices(eventId, page, hostUserId),
    queryFn: () => customEventsService.getVoiceMessages(eventId, page, hostUserId),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => customEventsService.deleteVoiceMessage(id),
    onSuccess: () => {
      toast.success("تم الحذف بنجاح");
      setDeleteId(null);
      void queryClient.invalidateQueries({ queryKey: ["private-events", "voices", eventId] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const columns: ColumnDef<CustomVoiceMessage>[] = [
    {
      header: "الاسم",
      render: (m) => m.custom_event_user?.name || m.event_user?.name || "-",
    },
    {
      header: "الجوال",
      render: (m) => (
        <span dir="ltr">{m.custom_event_user?.mobile || m.event_user?.mobile || "-"}</span>
      ),
    },
    {
      header: "الرسالة الصوتية",
      render: (m) =>
        voiceSrc(m) ? (
          <audio controls src={voiceSrc(m)} className="h-9 max-w-[260px]" />
        ) : (
          <span className="text-xs text-slate-400">لا يوجد ملف</span>
        ),
    },
    { header: "التاريخ", render: (m) => m.created_at?.split("T")[0] || "-" },
    ...(deletable
      ? [
          {
            header: "حذف",
            render: (m: CustomVoiceMessage) => (
              <button
                type="button"
                onClick={() => setDeleteId(m.id)}
                className="p-2 rounded-lg bg-red-50 text-red-500 hover:bg-red-500 hover:text-white cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            ),
          } as ColumnDef<CustomVoiceMessage>,
        ]
      : []),
  ];

  if (query.isError) return <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-primary font-bold">
        <Mic className="w-5 h-5" />
        <h2 className="text-lg text-slate-800 dark:text-white">الرسائل الصوتية</h2>
      </div>
      <DataTable
        data={query.data?.data ?? []}
        columns={columns}
        meta={query.data?.meta}
        onPageChange={setPage}
        isLoading={query.isLoading}
        keyExtractor={(m) => m.id}
      />
      <DeleteModal
        isOpen={deleteId !== null}
        message="هل تريد حذف هذه الرسالة الصوتية؟"
        isDeleting={deleteMutation.isPending}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId !== null) deleteMutation.mutate(deleteId);
        }}
      />
    </div>
  );
};
