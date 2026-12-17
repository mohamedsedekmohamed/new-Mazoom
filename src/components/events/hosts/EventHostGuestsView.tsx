"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LIVE_STATUS_QUERY } from "@/lib/queryClient";
import toast from "react-hot-toast";
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  Gift,
  LogIn,
  MapPin,
  MessageSquare,
  MoreHorizontal,
  QrCode,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useCrossPageSelection } from "@/hooks/useCrossPageSelection";
import { useDebounce } from "@/hooks/useDebounce";
import { eventsService } from "@/services/events.service";
import { EVENT_HOSTS_KEYS, HOST_REPORT_CARDS, eventHostsService, type HostGuest } from "@/services/eventHosts.service";
import { sendEventsService, type MediaType, type SendingMode } from "@/services/sendEvents.service";
import { parseApiError } from "@/utils/apiError";
import { exportToExcel } from "@/utils/excelExport";
import { cn, safeExternalUrl } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { FileUploadField } from "@/components/ui/FileUploadField";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";

const EVENT_LOGIN_URL = "https://www.mazoominvitations.com/event-login/";
const MEDIA_TYPES: Array<{ value: MediaType; label: string }> = [
  { value: "image", label: "🖼️ صورة" },
  { value: "video", label: "🎥 فيديو" },
  { value: "pdf", label: "📄 PDF" },
];

type Dialog =
  | { kind: "rowMenu"; row: HostGuest }
  | { kind: "confirm"; title: string; message: string; run: () => Promise<unknown> }
  | { kind: "count"; title: string; available: number; run: (n: number) => Promise<unknown> }
  | { kind: "personal"; row: HostGuest; mode: "congrats" | "apologize" }
  | { kind: "pickType"; title: string; run: (t: MediaType) => Promise<unknown> }
  | { kind: "pickMode"; then: "custom" | "congratulation" }
  | { kind: "custom"; mode: SendingMode }
  | { kind: "delete" };

/** Port of CradRouteItems/EventHostUsers.jsx — one host's report cards + guests with send actions */
export const EventHostGuestsView: React.FC<{ eventId: string; hostId: string }> = ({ eventId, hostId }) => {
  const canBulk = true; // legacy EventHostUsers.jsx had no role checks
  const queryClient = useQueryClient();

  const [type, setType] = useState("all");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 400);
  const [phoneSettingId, setPhoneSettingId] = useState("");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [text, setText] = useState("");
  const [count, setCount] = useState(1);
  const [mediaType, setMediaType] = useState<MediaType>("image");
  const [file, setFile] = useState<File | null>(null);

  const reportQuery = useQuery({
    queryKey: EVENT_HOSTS_KEYS.report(eventId, hostId),
    queryFn: () => eventHostsService.report(eventId, hostId),
    ...LIVE_STATUS_QUERY,
  });
  const guestsQuery = useQuery({
    queryKey: EVENT_HOSTS_KEYS.guests(eventId, hostId, type, page, debounced),
    queryFn: () => eventHostsService.guests(eventId, hostId, type, page, debounced),
    ...LIVE_STATUS_QUERY,
  });
  const phonesQuery = useQuery({ queryKey: ["send-broadcast", "phones"], queryFn: eventsService.getEventFormLists });

  const rows = useMemo(() => guestsQuery.data?.data ?? [], [guestsQuery.data]);
  // Selection survives paging/search: bulk actions get every selected row, not just this page's
  const { selectedIds, selectedRows: selected, onSelectionChange, clearSelection } = useCrossPageSelection(rows);
  const ids = () => selected.map((r) => r.id);

  const close = () => {
    setDialog(null);
    setText("");
    setCount(1);
    setFile(null);
    setMediaType("image");
  };

  const run = useMutation({
    mutationFn: async ({ fn }: { fn: () => Promise<unknown>; success: string }) => fn(),
    onSuccess: (res, { success }) => {
      toast.success((res as { message?: string } | undefined)?.message || success);
      clearSelection();
      close();
      void queryClient.invalidateQueries({ queryKey: ["event-hosts", "guests", eventId, hostId] });
      void queryClient.invalidateQueries({ queryKey: EVENT_HOSTS_KEYS.report(eventId, hostId) });
    },
    onError: (err) => toast.error(parseApiError(err, "حدث خطأ ❌").message),
  });
  const exec = (fn: () => Promise<unknown>, success = "تم التنفيذ بنجاح ✅") => run.mutate({ fn, success });

  const exportMutation = useMutation({
    mutationFn: () => eventHostsService.exportGuests(eventId, hostId, type),
    onSuccess: (data) =>
      exportToExcel({
        data,
        fileName: `event_${eventId}_host_${hostId}_${type}`,
        sheetName: "Users",
        columns: [
          { header: "Name", accessor: (u) => u.name },
          { header: "Mobile", accessor: (u) => u.mobile },
          { header: "UsersCount", accessor: (u) => u.users_count },
          { header: "ConfirmCount", accessor: (u) => u.confirm_count },
          { header: "ApologizeCount", accessor: (u) => u.apologize_count },
          { header: "ScanCount", accessor: (u) => u.scan_count },
        ],
      }),
    onError: (err) => toast.error(parseApiError(err, "حدث خطأ أثناء تنزيل الملف").message),
  });

  const needPhone = () => {
    if (!phoneSettingId) {
      toast.error("من فضلك اختر رقم الإرسال");
      return false;
    }
    return true;
  };
  const open = (d: Dialog) => {
    if (selected.length === 0) {
      toast.error("لم يتم اختيار أي مستخدم");
      return;
    }
    setDialog(d);
  };
  const confirm = (title: string, message: string, fn: () => Promise<unknown>) => setDialog({ kind: "confirm", title, message, run: fn });

  /** Legacy row dropdown (EventHostUsers.jsx actionGroups) */
  const rowGroups = (row: HostGuest) => [
    {
      title: "عمليات الإرسال",
      items: [
        { label: "QR أساسي", icon: <QrCode className="w-4 h-4" />, onClick: () => needPhone() && confirm("تأكيد الإرسال", "هل تريد إرسال QR Code لهذا المستخدم؟", () => sendEventsService.sendQr(row.id, phoneSettingId)) },
        { label: "QR جديد", icon: <RefreshCw className="w-4 h-4" />, onClick: () => needPhone() && confirm("تأكيد الإرسال", "هل تريد إرسال QR جديد لهذا المستخدم؟", () => sendEventsService.sendNewQr(row.id, phoneSettingId)) },
        ...(row.qr_image?.qr_link
          ? [{ label: "تنزيل QR", icon: <Download className="w-4 h-4" />, onClick: () => window.open(safeExternalUrl(row.qr_image!.qr_link), "_blank", "noopener") }]
          : []),
        { label: "الموقع", icon: <MapPin className="w-4 h-4" />, onClick: () => needPhone() && confirm("تأكيد الإرسال", "هل تريد إرسال موقع المناسبة؟", () => sendEventsService.sendLocation(row.id, phoneSettingId)) },
      ],
    },
    {
      title: "الإجراءات والرسائل",
      items: [
        {
          label: "قبول",
          icon: <Check className="w-4 h-4" />,
          onClick: () => {
            const available = (row.users_count ?? 1) - (row.accept_count ?? 0);
            if (available <= 0) {
              toast.error("لا يمكن القبول، العدد المتاح انتهى ❌");
              return;
            }
            setCount(1);
            setDialog({ kind: "count", title: "تأكيد القبول", available, run: (n) => sendEventsService.accept(row.id, n) });
          },
        },
        { label: "رفض", icon: <X className="w-4 h-4" />, onClick: () => confirm("تأكيد الرفض", "هل تريد رفض هذا المستخدم؟", () => sendEventsService.refuse(row.id)) },
        { label: "تهنئة", icon: <Gift className="w-4 h-4" />, onClick: () => setDialog({ kind: "personal", row, mode: "congrats" }) },
        { label: "اعتذار", icon: <MessageSquare className="w-4 h-4" />, onClick: () => setDialog({ kind: "personal", row, mode: "apologize" }) },
      ],
    },
    {
      title: "أدوات إضافية",
      items: [
        {
          label: "دخول",
          icon: <LogIn className="w-4 h-4" />,
          onClick: () => {
            const available = (row.users_count ?? 1) - (row.scan_count ?? 0);
            if (available <= 0) {
              toast.error("لا يمكن تسجيل الدخول، العدد المتاح انتهى ❌");
              return;
            }
            setCount(1);
            setDialog({ kind: "count", title: "تأكيد تسجيل الدخول", available, run: (n) => sendEventsService.login(row.id, n) });
          },
        },
        {
          label: "الرابط",
          icon: <Copy className="w-4 h-4" />,
          onClick: async () => {
            try {
              await navigator.clipboard.writeText(`${EVENT_LOGIN_URL}${row.code ?? ""}`);
              toast.success("تم نسخ رابط الدخول بنجاح ✅");
            } catch {
              toast.error("حصل خطأ أثناء نسخ الرابط ❌");
            }
          },
        },
      ],
    },
  ];

  const columns: ColumnDef<HostGuest>[] = [
    { header: "الاسم", accessorKey: "name" },
    { header: "الموبايل", render: (r) => <span dir="ltr">{r.mobile}</span> },
    { header: "رقم الكرسي", render: (r) => r.suit_num || "-" },
    { header: "QR مرسل", render: (r) => r.qr_sent || "-" },
    { header: "تم القبول", render: (r) => r.is_accepted || "-" },
    { header: "تم الإرسال", render: (r) => r.is_sent || "-" },
    { header: "تم المسح", render: (r) => r.scan || "-" },
    { header: "نوع الإرسال", render: (r) => r.send_type || "-" },
    { header: "الحالة", render: (r) => r.status || "-" },
    {
      header: "التحكم",
      render: (r) => (
        <button type="button" title="التحكم" onClick={() => setDialog({ kind: "rowMenu", row: r })} className="p-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white cursor-pointer">
          <MoreHorizontal className="w-4 h-4" />
        </button>
      ),
    },
  ];

  const report = reportQuery.data ?? {};

  return (
    <div className="space-y-5">
      <div className="w-full sm:w-80">
        <Select
          label="اختر رقم الواتساب للإرسال"
          value={phoneSettingId}
          onChange={(e) => setPhoneSettingId(e.target.value)}
          placeholder="اختر رقم الإرسال"
          options={(phonesQuery.data?.phones ?? []).map((p) => ({
            label: `${p.country_name || ""} (${p.phone_numer_id || ""}) - ${p.phone_number || p.id}`,
            value: p.id,
          }))}
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {HOST_REPORT_CARDS.map((c) => (
          <button
            key={c.type}
            type="button"
            onClick={() => {
              setType(c.type);
              setPage(1);
              clearSelection();
            }}
            className={cn(
              "rounded-2xl border p-4 text-center cursor-pointer transition-all hover:shadow-md",
              type === c.type ? "bg-primary text-white border-primary" : "bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700"
            )}
          >
            <p className={cn("text-xs mb-1", type === c.type ? "text-white/80" : "text-slate-400")}>{c.label}</p>
            <p className={cn("text-xl font-extrabold", type === c.type ? "text-white" : "text-primary")}>{report[c.field] ?? 0}</p>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-72">
          <Input placeholder="بحث بالاسم أو الجوال..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        {type !== "all" && (
          <Button variant="outline" onClick={() => { setType("all"); setPage(1); clearSelection(); }}>عرض الكل</Button>
        )}
        <Button variant="outline" className="ms-auto" isLoading={exportMutation.isPending} leftIcon={<FileSpreadsheet className="w-4 h-4 text-emerald-600" />} onClick={() => exportMutation.mutate()}>
          تحميل Excel
        </Button>
      </div>

      {canBulk && selectedIds.length > 0 && (
        <div className="flex flex-wrap gap-2 p-3 rounded-2xl bg-primary/5 border border-primary/20">
          <span className="text-sm font-bold text-primary self-center">المحدد: {selectedIds.length}</span>
          <Button size="sm" leftIcon={<Send className="w-4 h-4" />} onClick={() => needPhone() && open({ kind: "pickType", title: "إرسال Meta", run: (t) => sendEventsService.sendMeta(eventId, t, phoneSettingId, selected) })}>Meta</Button>
          <Button size="sm" variant="secondary" leftIcon={<Send className="w-4 h-4" />} onClick={() => open({ kind: "pickType", title: "إرسال بالتصميم القديم", run: (t) => sendEventsService.sendNewFormat(eventId, t, false, selected) })}>التصميم القديم</Button>
          <Button size="sm" variant="secondary" leftIcon={<Sparkles className="w-4 h-4" />} onClick={() => open({ kind: "pickType", title: "إرسال بالتصميم الجديد", run: (t) => sendEventsService.sendNewFormat(eventId, t, true, selected) })}>التصميم الجديد</Button>
          <Button size="sm" variant="secondary" leftIcon={<MessageSquare className="w-4 h-4" />} onClick={() => open({ kind: "pickMode", then: "custom" })}>رسالة مخصصة</Button>
          <Button size="sm" variant="secondary" leftIcon={<Gift className="w-4 h-4" />} onClick={() => open({ kind: "pickMode", then: "congratulation" })}>تهنئة</Button>
          <Button size="sm" variant="danger" leftIcon={<Trash2 className="w-4 h-4" />} onClick={() => open({ kind: "delete" })}>حذف</Button>
          <Button size="sm" variant="ghost" onClick={() => clearSelection()}>إلغاء التحديد</Button>
        </div>
      )}

      {guestsQuery.isError ? (
        <ErrorFallback error={guestsQuery.error} onRetry={() => void guestsQuery.refetch()} />
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          meta={guestsQuery.data?.meta}
          onPageChange={setPage}
          isLoading={guestsQuery.isLoading || run.isPending}
          keyExtractor={(r) => r.id}
          selectable={canBulk}
          selectedIds={selectedIds}
          onSelectionChange={onSelectionChange}
        />
      )}

      {/* ─── Dialogs ─── */}
      <Modal isOpen={dialog?.kind === "rowMenu"} onClose={close} title={dialog?.kind === "rowMenu" ? `التحكم — ${dialog.row.name}` : ""} maxWidthClass="max-w-xl">
        {dialog?.kind === "rowMenu" && (
          <div className="space-y-4">
            {rowGroups(dialog.row).map((g) => (
              <div key={g.title}>
                <p className="text-xs font-bold text-slate-400 mb-2">{g.title}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {g.items.map((it) => (
                    <button
                      key={it.label}
                      type="button"
                      onClick={() => {
                        setDialog(null);
                        void it.onClick();
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm hover:bg-primary hover:text-white cursor-pointer"
                    >
                      {it.icon}
                      {it.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal isOpen={dialog?.kind === "confirm"} onClose={close} title={dialog?.kind === "confirm" ? dialog.title : ""} maxWidthClass="max-w-sm">
        {dialog?.kind === "confirm" && (
          <div className="space-y-4">
            <p className="text-sm">{dialog.message}</p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={close}>إلغاء</Button>
              <Button isLoading={run.isPending} onClick={() => exec(dialog.run)}>تأكيد</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={dialog?.kind === "count"} onClose={close} title={dialog?.kind === "count" ? dialog.title : ""} maxWidthClass="max-w-sm">
        {dialog?.kind === "count" && (
          <div className="space-y-4">
            <p className="text-sm">العدد المتاح: <b>{dialog.available}</b></p>
            <Select
              value={String(count)}
              onChange={(e) => setCount(Number(e.target.value))}
              options={Array.from({ length: dialog.available }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))}
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={close}>إلغاء</Button>
              <Button isLoading={run.isPending} onClick={() => exec(() => dialog.run(count))}>تأكيد</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={dialog?.kind === "personal"}
        onClose={close}
        title={dialog?.kind === "personal" ? `${dialog.mode === "congrats" ? "إرسال تهنئة" : "إرسال اعتذار"} إلى ${dialog.row.name}` : ""}
        maxWidthClass="max-w-lg"
      >
        {dialog?.kind === "personal" && (
          <div className="space-y-4">
            <Textarea label="نص الرسالة" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
            <div className="flex justify-end">
              <Button
                isLoading={run.isPending}
                onClick={() => {
                  if (!text.trim()) {
                    toast.error("يجب كتابة رسالة ⚠️");
                    return;
                  }
                  exec(() => (dialog.mode === "congrats" ? sendEventsService.congratulate(dialog.row.id, text.trim()) : sendEventsService.apologize(dialog.row.id, text.trim())));
                }}
              >
                إرسال الآن
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={dialog?.kind === "pickType"} onClose={close} title={dialog?.kind === "pickType" ? dialog.title : ""} maxWidthClass="max-w-sm">
        {dialog?.kind === "pickType" && (
          <div className="grid grid-cols-3 gap-2">
            {MEDIA_TYPES.map((t) => (
              <Button key={t.value} variant="outline" disabled={run.isPending} onClick={() => exec(() => dialog.run(t.value), "تم الإرسال بنجاح")}>
                {t.label}
              </Button>
            ))}
          </div>
        )}
      </Modal>

      <Modal isOpen={dialog?.kind === "pickMode"} onClose={close} title="اختر نوع الإرسال" maxWidthClass="max-w-sm">
        {dialog?.kind === "pickMode" && (
          <div className="grid grid-cols-2 gap-2">
            {(["old", "new"] as const).map((mode) => (
              <Button
                key={mode}
                variant="outline"
                disabled={run.isPending}
                onClick={() => {
                  if (dialog.then === "custom") return setDialog({ kind: "custom", mode });
                  if (!needPhone()) return;
                  exec(() => sendEventsService.sendCongratulations(eventId, mode, phoneSettingId, ids()), "تم إرسال التهنئة بنجاح");
                }}
              >
                {mode === "old" ? "إرسال قديم" : "إرسال جديد"}
              </Button>
            ))}
          </div>
        )}
      </Modal>

      <Modal isOpen={dialog?.kind === "custom"} onClose={close} title="رسالة مخصصة" maxWidthClass="max-w-lg">
        {dialog?.kind === "custom" && (
          <div className="space-y-4">
            <Select label="نوع الملف" value={mediaType} onChange={(e) => setMediaType(e.target.value as MediaType)} options={MEDIA_TYPES} />
            <Textarea label="نص الرسالة" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
            <FileUploadField label="ملف جديد (اختياري — بدونه يُستخدم ملف المناسبة)" accept="image/*,video/*,application/pdf" file={file} onChange={setFile} maxSizeMB={20} />
            <div className="flex justify-end">
              <Button
                isLoading={run.isPending}
                onClick={() => {
                  if (!needPhone()) return;
                  if (!text.trim()) {
                    toast.error("اكتب الرسالة");
                    return;
                  }
                  exec(() => sendEventsService.sendCustomMessage({ eventId, mode: dialog.mode, type: mediaType, phoneSettingId, message: text, file, users: selected }), "تم الإرسال بنجاح");
                }}
              >
                إرسال ({selectedIds.length})
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <DeleteModal
        isOpen={dialog?.kind === "delete"}
        message={`هل تريد حذف ${selectedIds.length} مدعوين محددين؟`}
        isDeleting={run.isPending}
        onClose={close}
        onConfirm={() => exec(() => sendEventsService.deleteUsers(selectedIds), "تم حذف المستخدمين بنجاح")}
      />
    </div>
  );
};
