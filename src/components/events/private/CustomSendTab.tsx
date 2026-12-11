"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  Bell,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Heart,
  Image as ImageIcon,
  MapPin,
  MessageSquare,
  Mic,
  MoreHorizontal,
  QrCode,
  RefreshCw,
  Send,
} from "lucide-react";
import { ENV } from "@/constants/env";
import { useDebounce } from "@/hooks/useDebounce";
import { eventsService } from "@/services/events.service";
import type { EventUserItem } from "@/types";
import { cn, resolveMediaUrl } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useCustomSendActions } from "@/components/events/private/useCustomSendActions";

/** Guest login link for private invitations (legacy Send.jsx "نسخ الرابط") */
const CUSTOM_EVENT_LOGIN_URL = "https://mazoominvitations.com/event-login-custom/";

type Row = EventUserItem & { user_id?: number; confirm_count?: number; apologize_count?: number };

/**
 * Private-invitation "الدعوات" tab — port of legacy Privateinvitations/Event/Send.jsx.
 * GET /admin/custom_events/:id/send-events; actions go through the custom-event endpoints (sendPageApi.js).
 */
export const CustomSendTab: React.FC<{ eventId: string }> = ({ eventId }) => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 400);
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);
  const [menuRow, setMenuRow] = useState<Row | null>(null);

  const listQuery = useQuery({
    queryKey: ["send-events", eventId, true, page, debounced],
    queryFn: () => eventsService.getSendEventsList(eventId, page, true, debounced),
  });
  const rows = (listQuery.data?.data ?? []) as Row[];

  const { actions, modals } = useCustomSendActions(eventId, () => {
    setSelectedIds([]);
    void queryClient.invalidateQueries({ queryKey: ["send-events", eventId, true] });
  });

  const copyLink = async (row: Row) => {
    try {
      await navigator.clipboard.writeText(`${CUSTOM_EVENT_LOGIN_URL}${row.uu_id ?? ""}`);
      toast.success("تم نسخ الرابط");
    } catch {
      toast.error("فشل نسخ الرابط");
    }
  };

  const rowActions = (r: Row) => [
    { label: "الذكريات", icon: <ImageIcon className="w-4 h-4" />, onClick: () => actions.openMemories(r) },
    ...(r.qr
      ? [
          { label: "عرض QR", icon: <QrCode className="w-4 h-4" />, onClick: () => actions.openPreview(r.qr!) },
          { label: "تنزيل QR", icon: <Download className="w-4 h-4" />, onClick: () => window.open(resolveMediaUrl(r.qr!, ENV.API_BASE_URL), "_blank", "noopener") },
        ]
      : []),
    { label: "إرسال دعوة PDF", icon: <FileText className="w-4 h-4" />, onClick: () => actions.sendInvitation([r.id], "pdf") },
    { label: "تهنئة", icon: <Heart className="w-4 h-4" />, onClick: () => actions.sendCongratulations([r.id]) },
    { label: "رسالة مخصصة", icon: <MessageSquare className="w-4 h-4" />, onClick: () => actions.openCustomMessage([r.id]) },
    { label: "نسخ الرابط", icon: <Copy className="w-4 h-4" />, onClick: () => void copyLink(r) },
    { label: "إعادة إرسال QR", icon: <RefreshCw className="w-4 h-4" />, onClick: () => actions.resendQr([r.id]) },
    { label: "إرسال الموقع", icon: <MapPin className="w-4 h-4" />, onClick: () => actions.sendLocation(r.id) },
    { label: "تحديث الحالة", icon: <CheckCircle2 className="w-4 h-4" />, onClick: () => actions.openStatus(r) },
    { label: "تذكير", icon: <Bell className="w-4 h-4" />, onClick: () => actions.openReminder([r.id]) },
    { label: "رسالة شخصية", icon: <MessageSquare className="w-4 h-4" />, onClick: () => actions.openPersonalMessage([r.id], `رسالة إلى ${r.name}`) },
    ...(r.user_id ? [{ label: "الرسائل الصوتية", icon: <Mic className="w-4 h-4" />, onClick: () => actions.openHostVoice(r.user_id!) }] : []),
  ];

  const columns: ColumnDef<Row>[] = [
    { header: "اسم المدعو", accessorKey: "name" },
    { header: "رقم الهاتف", render: (r) => <span dir="ltr">{r.mobile}</span> },
    { header: "رقم الكرسي", render: (r) => r.suit_num ?? "-" },
    {
      header: "الإحصائيات",
      render: (r) => (
        <div className="flex flex-wrap gap-1 text-xs">
          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700">العدد: {r.users_count ?? 0}</span>
          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">تأكيد: {r.confirm_count ?? 0}</span>
          <span className="px-2 py-0.5 rounded bg-red-50 text-red-600">اعتذار: {r.apologize_count ?? 0}</span>
          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-600">مسح: {r.scan_count ?? 0}</span>
        </div>
      ),
    },
    {
      header: "الحالة",
      render: (r) => (
        <span className={cn("px-2 py-1 rounded-lg text-xs font-bold", r.scan === "yes" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500")}>
          {r.scan === "yes" ? "تم الحضور" : "لم يتم الحضور"}
        </span>
      ),
    },
    {
      header: "الإجراءات",
      render: (r) => (
        <button
          type="button"
          title="الإجراءات"
          onClick={() => setMenuRow(r)}
          className="p-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white cursor-pointer"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="max-w-sm w-full">
          <Input
            placeholder="بحث بالاسم أو الجوال..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>إلغاء التحديد</Button>
            <Button size="sm" variant="secondary" leftIcon={<Bell className="w-4 h-4" />} onClick={() => actions.openReminder(selectedIds)}>تذكير ({selectedIds.length})</Button>
            <Button size="sm" variant="secondary" leftIcon={<MessageSquare className="w-4 h-4" />} onClick={() => actions.openPersonalMessage(selectedIds, "رسالة شخصية")}>رسالة ({selectedIds.length})</Button>
            <Button size="sm" variant="secondary" disabled={actions.busy} leftIcon={<Heart className="w-4 h-4" />} onClick={() => actions.sendCongratulations(selectedIds)}>تهنئة ({selectedIds.length})</Button>
            <Button size="sm" variant="secondary" leftIcon={<MessageSquare className="w-4 h-4" />} onClick={() => actions.openCustomMessage(selectedIds)}>رسالة مخصصة ({selectedIds.length})</Button>
            <Button size="sm" variant="secondary" disabled={actions.busy} leftIcon={<RefreshCw className="w-4 h-4" />} onClick={() => actions.resendQr(selectedIds)}>إعادة إرسال QR ({selectedIds.length})</Button>
            <Button size="sm" disabled={actions.busy} leftIcon={<Send className="w-4 h-4" />} onClick={() => actions.sendInvitation(selectedIds, "pdf")}>إرسال دعوة PDF ({selectedIds.length})</Button>
          </div>
        )}
      </div>

      {listQuery.isError ? (
        <ErrorFallback error={listQuery.error} onRetry={() => void listQuery.refetch()} />
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          meta={listQuery.data?.meta}
          onPageChange={setPage}
          isLoading={listQuery.isLoading}
          keyExtractor={(r) => r.id}
          selectable
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
        />
      )}

      <Modal isOpen={Boolean(menuRow)} onClose={() => setMenuRow(null)} title={`الإجراءات — ${menuRow?.name ?? ""}`} maxWidthClass="max-w-xl">
        {menuRow && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {rowActions(menuRow).map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={() => {
                  setMenuRow(null);
                  a.onClick();
                }}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm hover:bg-primary hover:text-white cursor-pointer"
              >
                {a.icon}
                {a.label}
              </button>
            ))}
          </div>
        )}
      </Modal>

      {modals}
    </div>
  );
};
