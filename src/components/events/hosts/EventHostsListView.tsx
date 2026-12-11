"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  Info,
  MessageSquare,
  Mic,
  Pencil,
  Phone,
  PhoneOff,
  Plus,
  Send,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDebounce } from "@/hooks/useDebounce";
import { EVENT_HOSTS_KEYS, eventHostsService, type EventHost } from "@/services/eventHosts.service";
import { MEDIA_KEYS, mediaService } from "@/services/media.service";
import type { CallSessionPayload } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { cn } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { eventHostsHref } from "@/components/events/hosts/EventSubPage";

/** Legacy UserChatModal: /api/admin/user_chat/messages|send_message|read_all for one host */
const HostChatModal: React.FC<{ host: EventHost | null; onClose: () => void }> = ({ host, onClose }) => {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const messagesQuery = useQuery({
    queryKey: MEDIA_KEYS.messages(host?.id ?? ""),
    queryFn: async () => {
      const msgs = await mediaService.getMessages(host!.id);
      void mediaService.markAllRead(host!.id).catch(() => undefined);
      return msgs;
    },
    enabled: Boolean(host),
  });
  const send = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append("user_id", String(host!.id));
      fd.append("message", text.trim());
      fd.append("type", "text");
      return mediaService.sendMessage(fd);
    },
    onSuccess: () => {
      setText("");
      void queryClient.invalidateQueries({ queryKey: MEDIA_KEYS.messages(host!.id) });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  return (
    <Modal isOpen={Boolean(host)} onClose={onClose} title={`محادثة ${host?.name ?? ""}`} maxWidthClass="max-w-lg">
      <div className="space-y-3">
        <div className="max-h-[55vh] overflow-y-auto space-y-2">
          {messagesQuery.isLoading ? (
            <p className="text-sm text-slate-400 text-center py-6">جاري التحميل...</p>
          ) : (messagesQuery.data?.length ?? 0) === 0 ? (
            <p className="text-sm text-slate-400 text-center py-6">لا توجد رسائل</p>
          ) : (
            messagesQuery.data!.map((m) => {
              const fromUser = m.sender_type === "user";
              return (
                <div key={m.id} className={cn("flex", fromUser ? "justify-start" : "justify-end")}>
                  <div className={cn("max-w-[80%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap", fromUser ? "bg-slate-100 dark:bg-slate-700" : "bg-primary text-white")}>
                    {m.message || (m.media_url || m.file ? "📎 مرفق" : "")}
                  </div>
                </div>
              );
            })
          )}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) send.mutate();
          }}
        >
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتب رسالة..." />
          <Button type="submit" isLoading={send.isPending} leftIcon={<Send className="w-4 h-4" />}>إرسال</Button>
        </form>
      </div>
    </Modal>
  );
};

/** Port of CradRouteItems/EventHost.jsx — "أصحاب الحدث" of an event */
export const EventHostsListView: React.FC<{ eventId: string }> = ({ eventId }) => {
  const { role } = useAuth();
  const queryClient = useQueryClient();
  const base = eventHostsHref(eventId);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 400);
  const [deleteTarget, setDeleteTarget] = useState<EventHost | null>(null);
  const [chatHost, setChatHost] = useState<EventHost | null>(null);
  const [call, setCall] = useState<{ host: EventHost; session: CallSessionPayload } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [importFor, setImportFor] = useState<number | null>(null);

  const query = useQuery({
    queryKey: EVENT_HOSTS_KEYS.list(eventId, page, debounced),
    queryFn: () => eventHostsService.list(eventId, page, debounced),
  });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["event-hosts"] });

  const del = useMutation({
    mutationFn: (id: number) => eventHostsService.remove(id),
    onSuccess: () => {
      toast.success("تم حذف صاحب المناسبة بنجاح");
      setDeleteTarget(null);
      refresh();
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const importMutation = useMutation({
    mutationFn: ({ hostId, file }: { hostId: number; file: File }) => eventHostsService.importExcel(eventId, hostId, file),
    onSuccess: () => {
      toast.success("تم استيراد البيانات بنجاح");
      refresh();
    },
    onError: () => toast.error("حدث خطأ أثناء رفع الملف، تأكد من صيغة Excel الصحيحة"),
    onSettled: () => setImportFor(null),
  });

  const startCall = useMutation({
    mutationFn: (host: EventHost) => mediaService.startCall(host.id, "voice"),
    onSuccess: (session, host) => {
      setCall({ host, session });
      toast.success(`جاري الاتصال بـ ${host.name}`);
    },
    onError: (err) => toast.error(parseApiError(err, "فشل بدء المكالمة").message),
  });
  const endCall = useMutation({
    mutationFn: (callId: number | string) => mediaService.endCall(callId),
    onSettled: () => setCall(null),
  });

  const iconBtn = "p-2 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-primary hover:text-white cursor-pointer";

  const columns: ColumnDef<EventHost>[] = [
    { header: "الاسم", accessorKey: "name" },
    { header: "رقم الهاتف", render: (r) => <span dir="ltr">{`${r.mobile_code || ""} ${r.mobile || ""}`.trim()}</span> },
    { header: "البريد الإلكتروني", render: (r) => r.email || "-" },
    { header: "النوع", render: (r) => r.role ?? "-" },
    { header: "المتاح", render: (r) => r.balance ?? 0 },
    { header: "الرصيد", render: (r) => r.available ?? 0 },
    { header: "تاريخ الإنشاء", render: (r) => r.created_at?.split("T")[0] ?? "-" },
    {
      header: "الإجراءات",
      render: (r) => (
        <div className="flex flex-wrap gap-1.5">
          <Link href={`${base}/${r.id}`} title="المدعوين والتقرير" className={iconBtn}><Users className="w-4 h-4" /></Link>
          <button type="button" title="محادثة وشات (User Chat)" onClick={() => setChatHost(r)} className={iconBtn}><MessageSquare className="w-4 h-4" /></button>
          <button type="button" title="اتصال صوتي (Voice Call)" disabled={startCall.isPending || Boolean(call)} onClick={() => startCall.mutate(r)} className={iconBtn}><Phone className="w-4 h-4" /></button>
          <Link href={`${base}/${r.id}/info`} title="بيانات الشخص" className={iconBtn}><Info className="w-4 h-4" /></Link>
          <Link href={`${base}/${r.id}/voices`} title="صوت التهنئة" className={iconBtn}><Mic className="w-4 h-4" /></Link>
          <Link href={`${base}/${r.id}/edit`} title="تعديل" className={iconBtn}><Pencil className="w-4 h-4" /></Link>
          {role !== "scan_employee" && (
            <Link href={`${base}/${r.id}/add-member`} title="إضافة مدعوين" className={iconBtn}><UserPlus className="w-4 h-4" /></Link>
          )}
          <button
            type="button"
            title="استيراد Excel"
            disabled={importMutation.isPending}
            onClick={() => {
              setImportFor(r.id);
              fileRef.current?.click();
            }}
            className={iconBtn}
          >
            <Upload className={cn("w-4 h-4", importFor === r.id && importMutation.isPending && "animate-pulse")} />
          </button>
          <button type="button" title="حذف" onClick={() => setDeleteTarget(r)} className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white cursor-pointer">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-full sm:w-72">
          <Input placeholder="بحث بالاسم أو الجوال..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <Link href={`${base}/add`}>
          <Button leftIcon={<Plus className="w-4 h-4" />}>إضافة مضيف</Button>
        </Link>
      </div>

      {call && (
        <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-emerald-50 text-emerald-800 border border-emerald-200">
          <span className="text-sm font-bold">مكالمة صوتية مع {call.host.name}</span>
          <Button size="sm" variant="danger" leftIcon={<PhoneOff className="w-4 h-4" />} isLoading={endCall.isPending} onClick={() => (call.session.call_id ? endCall.mutate(call.session.call_id) : setCall(null))}>
            إنهاء
          </Button>
        </div>
      )}

      {query.isError ? (
        <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <DataTable data={query.data?.data ?? []} columns={columns} meta={query.data?.meta} onPageChange={setPage} isLoading={query.isLoading} keyExtractor={(r) => r.id} />
      )}

      <input
        ref={fileRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && importFor !== null) importMutation.mutate({ hostId: importFor, file });
          e.target.value = "";
        }}
      />

      <HostChatModal host={chatHost} onClose={() => setChatHost(null)} />

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        itemName={deleteTarget?.name}
        isDeleting={del.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && del.mutate(deleteTarget.id)}
      />
    </div>
  );
};
