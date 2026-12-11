"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  CheckCircle2,
  FileSpreadsheet,
  Heart,
  Image as ImageIcon,
  MapPin,
  MessageSquare,
  QrCode,
  RefreshCw,
  Send,
} from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import {
  CUSTOM_EVENTS_KEYS,
  HOST_DETAILS_TABS,
  customEventsService,
  type HostDetailsTabKey,
} from "@/services/customEvents.service";
import { exportToExcel } from "@/utils/excelExport";
import { cn } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input } from "@/components/ui/Input";
import { useCustomSendActions } from "@/components/events/private/useCustomSendActions";

interface HostRow {
  id: number;
  name: string;
  mobile: string;
  qr?: string | null;
  uu_id?: string | null;
  users_count?: number;
  confirm_count?: number;
  apologize_count?: number;
  scan_count?: number;
  scanned?: boolean;
  message?: string;
  type?: string;
  created_at?: string;
}

const STAT_LABELS: Record<string, string> = {
  visitors_count: "الزوار",
  qr_count: "QR",
  congratulation_msg: "رسائل التهنئة",
  apologize_msg: "رسائل الاعتذار",
  apologize_count: "المعتذرون",
  confirm_count: "المؤكدون",
};

/** Normalises rows exactly like Details.jsx getData() */
function toRows(tab: HostDetailsTabKey, raw: Array<Record<string, unknown>>): HostRow[] {
  const isMessages = HOST_DETAILS_TABS.find((t) => t.key === tab)?.isMessages;
  return raw.map((item, idx) => {
    if (isMessages) {
      const user = (item.user ?? {}) as { id?: number; name?: string; mobile?: string };
      return {
        id: Number(user.id ?? item.custom_user_id ?? item.id ?? -idx - 1),
        name: user.name || "غير محدد",
        mobile: user.mobile || "غير محدد",
        message: (item.msg as string) || "لا توجد رسالة",
        type: (item.type as string) || "غير محدد",
        created_at: (item.created_at as string)?.split("T")[0] || "غير محدد",
      };
    }
    return {
      id: Number(item.id ?? -idx - 1),
      name: String(item.name ?? ""),
      mobile: String(item.mobile ?? ""),
      qr: item.qr as string | null,
      uu_id: item.uu_id as string | null,
      users_count: item.users_count as number,
      confirm_count: item.confirm_count as number,
      apologize_count: item.apologize_count as number,
      scan_count: item.scan_count as number,
      scanned: item.scan === "yes",
    };
  });
}

/**
 * Port of Privateinvitations/Event/Report/Details.jsx — one event host's guests.
 * Send actions are shared with the private "الدعوات" tab via useCustomSendActions.
 */
export const HostDetailsView: React.FC<{ eventId: string; userId: string }> = ({ eventId, userId }) => {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<HostDetailsTabKey>("visitor");
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 400);
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);

  const isMessagesTab = Boolean(HOST_DETAILS_TABS.find((t) => t.key === tab)?.isMessages);

  const statsQuery = useQuery({
    queryKey: CUSTOM_EVENTS_KEYS.hostReport(eventId, userId),
    queryFn: () => customEventsService.getHostReport(eventId, userId),
  });

  const rowsQuery = useQuery({
    queryKey: CUSTOM_EVENTS_KEYS.hostTab(eventId, userId, tab, debounced),
    queryFn: async () => toRows(tab, await customEventsService.getHostTabRows(eventId, userId, tab, debounced)),
  });
  const rows = rowsQuery.data ?? [];

  const { actions, modals } = useCustomSendActions(eventId, () => {
    setSelectedIds([]);
    void queryClient.invalidateQueries({ queryKey: ["private-events", "host-tab", eventId, userId] });
    void queryClient.invalidateQueries({ queryKey: CUSTOM_EVENTS_KEYS.hostReport(eventId, userId) });
  });

  const userColumns: ColumnDef<HostRow>[] = [
    { header: "الاسم", accessorKey: "name" },
    { header: "الجوال", render: (r) => <span dir="ltr">{r.mobile}</span> },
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
        <span className={cn("text-xs font-bold", r.scanned ? "text-emerald-600" : "text-slate-400")}>
          {r.scanned ? "تم الحضور" : "لم يتم الحضور"}
        </span>
      ),
    },
    {
      header: "الإجراءات",
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          {r.qr && (
            <button type="button" title="QR" onClick={() => actions.openPreview(r.qr!)} className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 cursor-pointer">
              <QrCode className="w-4 h-4" />
            </button>
          )}
          <button type="button" title="إرسال الموقع" onClick={() => actions.sendLocation(r.id)} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 cursor-pointer">
            <MapPin className="w-4 h-4" />
          </button>
          <button type="button" title="رسالة شخصية" onClick={() => actions.openPersonalMessage([r.id], `رسالة إلى ${r.name}`)} className="p-1.5 rounded-lg bg-purple-50 text-purple-600 cursor-pointer">
            <MessageSquare className="w-4 h-4" />
          </button>
          <button type="button" title="تحديث الحالة" onClick={() => actions.openStatus(r)} className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 cursor-pointer">
            <CheckCircle2 className="w-4 h-4" />
          </button>
          <button type="button" title="الذكريات" onClick={() => actions.openMemories(r)} className="p-1.5 rounded-lg bg-amber-50 text-amber-600 cursor-pointer">
            <ImageIcon className="w-4 h-4" />
          </button>
          <button type="button" title="تذكير" onClick={() => actions.openReminder([r.id])} className="p-1.5 rounded-lg bg-orange-50 text-orange-600 cursor-pointer">
            <Bell className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const messageColumns: ColumnDef<HostRow>[] = [
    { header: "الاسم", accessorKey: "name" },
    { header: "الجوال", render: (r) => <span dir="ltr">{r.mobile}</span> },
    { header: "الرسالة", render: (r) => <span className="whitespace-pre-wrap">{r.message}</span> },
    { header: "النوع", render: (r) => r.type },
    { header: "التاريخ", render: (r) => r.created_at },
  ];

  const stats = statsQuery.data ?? {};

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {Object.entries(STAT_LABELS).map(([key, label]) => (
          <div key={key} className="rounded-2xl border border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 text-center">
            <p className="text-xs text-slate-400 mb-1">{label}</p>
            <p className="text-xl font-extrabold text-primary">{stats[key] ?? 0}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {HOST_DETAILS_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              setTab(t.key);
              setSelectedIds([]);
            }}
            className={cn(
              "px-4 py-2 rounded-xl text-sm font-bold cursor-pointer",
              tab === t.key ? "bg-primary text-white" : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="max-w-sm w-full">
          <Input placeholder="بحث..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2">
          {!isMessagesTab && selectedIds.length > 0 && (
            <>
              <Button size="sm" disabled={actions.busy} leftIcon={<Send className="w-4 h-4" />} onClick={() => actions.sendInvitation(selectedIds, "image")}>دعوة (صورة)</Button>
              <Button size="sm" disabled={actions.busy} variant="secondary" leftIcon={<Send className="w-4 h-4" />} onClick={() => actions.sendInvitation(selectedIds, "pdf")}>دعوة (PDF)</Button>
              <Button size="sm" disabled={actions.busy} variant="secondary" leftIcon={<Heart className="w-4 h-4" />} onClick={() => actions.sendCongratulations(selectedIds)}>تهنئة</Button>
              <Button size="sm" disabled={actions.busy} variant="secondary" leftIcon={<RefreshCw className="w-4 h-4" />} onClick={() => actions.resendQr(selectedIds)}>إعادة إرسال QR</Button>
              <Button size="sm" variant="secondary" leftIcon={<MessageSquare className="w-4 h-4" />} onClick={() => actions.openCustomMessage(selectedIds)}>رسالة مخصصة</Button>
              <Button size="sm" variant="secondary" leftIcon={<Bell className="w-4 h-4" />} onClick={() => actions.openReminder(selectedIds)}>تذكير ({selectedIds.length})</Button>
            </>
          )}
          <Button
            size="sm"
            variant="outline"
            disabled={rows.length === 0}
            leftIcon={<FileSpreadsheet className="w-4 h-4 text-emerald-600" />}
            onClick={() =>
              exportToExcel({
                data: rows,
                fileName: `event_${eventId}_host_${userId}_${tab}`,
                columns: isMessagesTab
                  ? [
                      { header: "Name", accessor: (r) => r.name },
                      { header: "Mobile", accessor: (r) => r.mobile },
                      { header: "Message", accessor: (r) => r.message },
                      { header: "Type", accessor: (r) => r.type },
                      { header: "Date", accessor: (r) => r.created_at },
                    ]
                  : [
                      { header: "Name", accessor: (r) => r.name },
                      { header: "Mobile", accessor: (r) => r.mobile },
                      { header: "UsersCount", accessor: (r) => r.users_count },
                      { header: "ConfirmCount", accessor: (r) => r.confirm_count },
                      { header: "ApologizeCount", accessor: (r) => r.apologize_count },
                      { header: "ScanCount", accessor: (r) => r.scan_count },
                    ],
              })
            }
          >
            تصدير Excel
          </Button>
        </div>
      </div>

      {rowsQuery.isError ? (
        <ErrorFallback error={rowsQuery.error} onRetry={() => void rowsQuery.refetch()} />
      ) : (
        <DataTable
          data={rows}
          columns={isMessagesTab ? messageColumns : userColumns}
          isLoading={rowsQuery.isLoading}
          keyExtractor={(r) => r.id}
          selectable={!isMessagesTab}
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
        />
      )}

      {modals}
    </div>
  );
};
