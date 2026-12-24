"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LIVE_STATUS_QUERY } from "@/lib/queryClient";
import toast from "react-hot-toast";
import {
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  Gift,
  Link2,
  LogIn,
  MapPin,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  QrCode,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCrossPageSelection } from "@/hooks/useCrossPageSelection";
import { useDebounce } from "@/hooks/useDebounce";
import { eventsService } from "@/services/events.service";
import {
  SEND_EVENTS_KEYS,
  SEND_STATUS_FILTERS,
  sendEventsService,
  validateCustomMediaFile,
  type EventUserStatus,
  type MediaType,
  type QrSentFilter,
  type SendEventUser,
  type SendingMode,
  type SendStatusFilter,
} from "@/services/sendEvents.service";
import { parseApiError } from "@/utils/apiError";
import { exportToExcel } from "@/utils/excelExport";
import { cn, safeExternalUrl } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { FileUploadField } from "@/components/ui/FileUploadField";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { DateReminderForm, ImageReminderForm } from "@/components/events/reminders/ReminderForms";

/** Guest login link used by the legacy "الرابط" action */
const EVENT_LOGIN_URL = "https://www.mazoominvitations.com/event-login/";

const MEDIA_TYPES: Array<{ value: MediaType; label: string }> = [
  { value: "image", label: "صورة" },
  { value: "video", label: "فيديو" },
  { value: "pdf", label: "PDF" },
];

const USER_STATUS: Record<string, { label: string; className: string }> = {
  attend: { label: "تأكيد الحضور", className: "text-green-600" },
  delivered: { label: "لم يتم التأكيد", className: "text-yellow-500" },
  read: { label: "قراءة", className: "text-blue-600" },
  "not-attend": { label: "لم يتم الحضور", className: "text-orange-600" },
  failed: { label: "فشل", className: "text-red-600" },
};

/** Options of "تغيير الحالة" (change_status_event_users) */
const STATUS_OPTIONS: Array<{ value: EventUserStatus; label: string; className: string }> = [
  { value: "hold", label: "انتظار", className: "text-slate-600" },
  { value: "sent", label: "تم الإرسال", className: "text-sky-600" },
  { value: "delivered", label: "تم التسليم", className: "text-yellow-600" },
  { value: "read", label: "تمت القراءة", className: "text-blue-600" },
  { value: "attend", label: "تأكيد الحضور", className: "text-green-600" },
  { value: "not-attend", label: "اعتذار / لن يحضر", className: "text-orange-600" },
  { value: "failed", label: "فشل", className: "text-red-600" },
];

const YesNo: React.FC<{ value?: string | number | null }> = ({ value }) =>
  value === "yes" || value === 1 || value === "1" ? (
    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
  ) : (
    <XCircle className="w-4 h-4 text-slate-300" />
  );

/** All dialogs of the tab — one open at a time, like the legacy popups */
type Dialog =
  | { kind: "confirm"; title: string; message: string; run: () => Promise<unknown> }
  | { kind: "count"; title: string; available: number; run: (count: number) => Promise<unknown> }
  | { kind: "rowMenu"; row: SendEventUser }
  | { kind: "personal"; row: SendEventUser; mode: "congrats" | "apologize" }
  | { kind: "edit"; row: SendEventUser }
  | { kind: "pickType"; title: string; run: (type: MediaType) => Promise<unknown> }
  /** ids/name: a reminder opened from one row's menu; without them the selected guests are used */
  | { kind: "pickMode"; action: "custom" | "congratulation" | "remember"; ids?: number[]; name?: string }
  | { kind: "customMessage"; mode: SendingMode }
  | { kind: "customMedia" }
  | { kind: "delete" }
  | { kind: "status"; row: SendEventUser }
  | { kind: "imageReminder"; ids: number[]; name?: string; bulk?: boolean }
  | { kind: "remember"; mode: SendingMode; ids: number[]; name?: string; bulk?: boolean };

/**
 * Events "الدعوات" tab — port of legacy EventKuwait/Info/Events/KwSend.jsx.
 * Private invitations have their own tab (CustomSendTab): different API.
 */
export const SendBroadcastTab: React.FC<{ eventId: string }> = ({ eventId }) => {
  const { role } = useAuth();
  const isScan = role === "scan_employee";
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 400);
  const [status, setStatus] = useState<SendStatusFilter>("all");
  const [qrSent, setQrSent] = useState<QrSentFilter>("");
  const [phoneSettingId, setPhoneSettingId] = useState("");
  const [dialog, setDialog] = useState<Dialog | null>(null);

  // dialog form state
  const [text, setText] = useState("");
  const [count, setCount] = useState(1);
  const [mediaType, setMediaType] = useState<MediaType>("image");
  const [file, setFile] = useState<File | null>(null);
  const [params, setParams] = useState<string[]>(["", "", "", "", ""]);
  const [editForm, setEditForm] = useState({ name: "", mobile: "", users_count: "" });

  const filters = { page, search: debounced, status, qrSent };
  const listQuery = useQuery({
    queryKey: SEND_EVENTS_KEYS.list(eventId, filters),
    queryFn: () => sendEventsService.getList(eventId, filters),
    ...LIVE_STATUS_QUERY,
  });
  const phonesQuery = useQuery({
    queryKey: ["send-broadcast", "phones"],
    queryFn: eventsService.getEventFormLists,
  });

  const users = useMemo(() => listQuery.data?.data ?? [], [listQuery.data]);
  // Selection survives paging/search: bulk actions get every selected row, not just this page's
  const { selectedIds, selectedRows: selectedUsers, onSelectionChange, clearSelection: resetSelection } = useCrossPageSelection(users);

  const close = () => {
    setDialog(null);
    setText("");
    setCount(1);
    setFile(null);
    setMediaType("image");
    setParams(["", "", "", "", ""]);
  };

  const run = useMutation({
    mutationFn: async ({ fn }: { fn: () => Promise<unknown>; success?: string; clearSelection?: boolean }) => fn(),
    onSuccess: (res, { success, clearSelection }) => {
      const msg = (res as { message?: string } | undefined)?.message;
      toast.success(success ?? msg ?? "تم التنفيذ بنجاح ✅");
      if (clearSelection) resetSelection();
      close();
      void queryClient.invalidateQueries({ queryKey: ["send-events", eventId] });
    },
    onError: (err) => toast.error(parseApiError(err, "حدث خطأ ❌").message),
  });
  const exec = (fn: () => Promise<unknown>, success?: string, clearSelection = false) =>
    run.mutate({ fn, success, clearSelection });

  const exportMutation = useMutation({
    mutationFn: () => sendEventsService.getAllForExport(eventId),
    onSuccess: (rows) =>
      exportToExcel({
        data: rows,
        fileName: `event_${eventId}_users`,
        sheetName: "Users",
        columns: [
          { header: "Name", accessor: (r) => r.name },
          { header: "Mobile", accessor: (r) => r.mobile || "N/A" },
          { header: "ScanCount", accessor: (r) => r.scan_count },
          { header: "users_count", accessor: (r) => r.users_count },
          { header: "accept_count", accessor: (r) => r.accept_count },
        ],
      }),
    onError: (err) => toast.error(parseApiError(err, "حدث خطأ أثناء تنزيل الملف").message),
  });

  const needPhone = () => {
    if (!phoneSettingId) {
      toast.error("من فضلك اختر رقم الإرسال أولاً");
      return false;
    }
    return true;
  };
  const needSelection = () => {
    if (selectedUsers.length === 0) {
      toast.error("لم يتم اختيار أي مستخدم");
      return false;
    }
    return true;
  };
  const confirm = (title: string, message: string, fn: () => Promise<unknown>) =>
    setDialog({ kind: "confirm", title, message, run: fn });

  const ids = () => selectedUsers.map((u) => u.id);

  /** Attendance confirmation invitation (new_setting_id = chosen WhatsApp sender) */
  const sendAttendance = (uids: number[], name?: string) => {
    if (!needPhone()) return;
    confirm(
      "تأكيد إرسال رسالة التأكيد",
      name ? `هل تريد إرسال دعوة تأكيد الحضور إلى ${name}؟` : `هل تريد إرسال دعوة تأكيد الحضور إلى ${uids.length} مدعو؟`,
      () => sendEventsService.sendAttendanceConfirmation(uids, phoneSettingId)
    );
  };

  // ─── Row action menu (legacy grouped dropdown) ───────────────────────────
  const rowGroups = (row: SendEventUser) => {
    const qrBasic = {
      label: "QR أساسي",
      icon: <QrCode className="w-4 h-4" />,
      onClick: () => needPhone() && confirm("تأكيد الإرسال", "هل تريد إرسال QR Code لهذا المستخدم؟", () => sendEventsService.sendQr(row.id, phoneSettingId)),
    };
    const login = {
      label: "دخول",
      icon: <LogIn className="w-4 h-4" />,
      onClick: () => {
        const available = (row.users_count ?? 1) - (row.scan_count ?? 0);
        if (available <= 0) { toast.error("لا يمكن تسجيل الدخول، العدد المتاح انتهى ❌"); return; }
        setCount(1);
        setDialog({ kind: "count", title: "تأكيد تسجيل الدخول", available, run: (n) => sendEventsService.login(row.id, n) });
      },
    };
    if (isScan) return [{ title: "الإجراءات", items: [qrBasic, login] }];
    return [
      {
        title: "إرسالات جديدة",
        items: [
          { label: "تهنئة جديدة", icon: <Sparkles className="w-4 h-4" />, onClick: () => confirm("تأكيد إرسال التهنئة", "هل تريد إرسال رسالة التهنئة الجديدة لهذا المستخدم؟", () => sendEventsService.extraTemplate("send_congratulation_ar_new", row.id)) },
          { label: "رد اعتذار", icon: <X className="w-4 h-4" />, onClick: () => confirm("تأكيد إرسال الرد", "هل تريد إرسال رد الاعتذار لهذا المستخدم؟", () => sendEventsService.extraTemplate("reply_apologize", row.id)) },
          { label: "تغيير الحالة", icon: <Tag className="w-4 h-4" />, onClick: () => setDialog({ kind: "status", row }) },
          {
            label: "إرسال فلو",
            icon: <Send className="w-4 h-4" />,
            onClick: () => {
              setCount(row.users_count || 1);
              setDialog({ kind: "count", title: "تأكيد إرسال Flow", available: 0, run: (n) => sendEventsService.extraTemplate("send_flow", row.id, n) });
            },
          },
        ],
      },
      {
        title: "عمليات الإرسال",
        items: [
          qrBasic,
          { label: "QR جديد", icon: <RefreshCw className="w-4 h-4" />, onClick: () => needPhone() && confirm("تأكيد الإرسال", "هل تريد إرسال QR جديد لهذا المستخدم؟", () => sendEventsService.sendNewQr(row.id, phoneSettingId)) },
          ...(row.qr_image?.qr_link
            ? [{ label: "تنزيل QR", icon: <Download className="w-4 h-4" />, onClick: () => window.open(safeExternalUrl(row.qr_image!.qr_link), "_blank", "noopener") }]
            : []),
          {
            label: "دعوة لينك",
            icon: <Link2 className="w-4 h-4" />,
            onClick: () => needPhone() && setDialog({ kind: "pickType", title: "إرسال دعوة بالرابط", run: (t) => sendEventsService.sendLinkInvitation(t, phoneSettingId, [row.id]) }),
          },
          { label: "الموقع", icon: <MapPin className="w-4 h-4" />, onClick: () => needPhone() && confirm("تأكيد الإرسال", "هل تريد إرسال موقع المناسبة؟", () => sendEventsService.sendLocation(row.id, phoneSettingId)) },
          { label: "تذكير", icon: <Bell className="w-4 h-4" />, onClick: () => needPhone() && setDialog({ kind: "pickMode", action: "remember", ids: [row.id], name: row.name }) },
          { label: "التذكير بالصورة", icon: <BellRing className="w-4 h-4" />, onClick: () => setDialog({ kind: "imageReminder", ids: [row.id], name: row.name }) },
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
              if (available <= 0) { toast.error("لا يمكن القبول، العدد المتاح انتهى ❌"); return; }
              setCount(1);
              setDialog({ kind: "count", title: "تأكيد القبول", available, run: (n) => sendEventsService.accept(row.id, n) });
            },
          },
          { label: "رفض", icon: <X className="w-4 h-4" />, onClick: () => confirm("تأكيد الرفض", "هل تريد رفض هذا المستخدم؟", () => sendEventsService.refuse(row.id)) },
          { label: "تهنئة", icon: <Gift className="w-4 h-4" />, onClick: () => setDialog({ kind: "personal", row, mode: "congrats" }) },
          { label: "اعتذار", icon: <MessageSquare className="w-4 h-4" />, onClick: () => setDialog({ kind: "personal", row, mode: "apologize" }) },
          { label: "رسالة تأكيد", icon: <Send className="w-4 h-4" />, onClick: () => sendAttendance([row.id], row.name) },
        ],
      },
      {
        title: "أدوات إضافية",
        items: [
          login,
          { label: "تحقق QR", icon: <ShieldCheck className="w-4 h-4" />, onClick: () => confirm("تأكيد التحقق", "هل تريد تأكيد التحقق من QR Code لهذا المستخدم؟", () => sendEventsService.verifyQr(row.id)) },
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
          { label: "تفاصيل", icon: <Bell className="w-4 h-4" />, onClick: () => needPhone() && confirm("تفاصيل المستخدم", "هل تريد إرسال تفاصيل المناسبة لهذا المستخدم؟", () => sendEventsService.sendDetails([row.id], phoneSettingId)) },
          { label: "زفاف", icon: <Gift className="w-4 h-4" />, onClick: () => needPhone() && confirm("إرسال رسالة زفاف", "هل تريد إرسال رسالة الزفاف لهذا المستخدم؟", () => sendEventsService.sendWedding([row.id], phoneSettingId)) },
        ],
      },
    ];
  };

  // ─── Columns (legacy `columns` / `columnScan`) ───────────────────────────
  const columns: ColumnDef<SendEventUser>[] = [
    { header: "المدعو", accessorKey: "name" },
    { header: "رقم الهاتف", render: (r) => <span dir="ltr">{r.mobile}</span> },
    ...(!isScan ? [{ header: "رقم الأرسال", render: (r: SendEventUser) => <span dir="ltr">{r.phone_number ?? "-"}</span> }] : []),
    { header: "رقم الكرسي", render: (r) => (r.suit_num == 0 ? "0" : r.suit_num ?? "-") },
    { header: "الارسال", render: (r) => r.sent_from ?? "-" },
    {
      header: "رقم الحضور",
      render: (r) => (
        <div className="flex flex-wrap gap-1 text-xs">
          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700">العدد: {r.users_count ?? 1}</span>
          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">قبول: {r.accept_count ?? 0}</span>
          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-600">مسح: {r.scan_count ?? 0}</span>
        </div>
      ),
    },
    {
      header: "الحالة",
      render: (r: SendEventUser) => {
        const s = USER_STATUS[r.status ?? ""];
        return <span className={cn("text-xs font-semibold", s?.className ?? "text-slate-500")}>{s?.label ?? r.status ?? "-"}</span>;
      },
    },
    { header: "scan", render: (r) => <YesNo value={r.scan} /> },
    { header: "وصول", render: (r) => <YesNo value={r.is_delivered} /> },
    ...(!isScan ? [{ header: "تذكر", render: (r: SendEventUser) => <YesNo value={r.remember ? "yes" : "no"} /> }] : []),
    { header: "قراءة", render: (r) => <YesNo value={r.is_read} /> },
    { header: "قبول", render: (r) => <YesNo value={r.is_accepted} /> },
    { header: "رفض", render: (r) => <YesNo value={r.is_refused} /> },
    { header: "QR", render: (r) => <YesNo value={r.qr_sent} /> },
    { header: "ميتا", render: (r: SendEventUser) => <YesNo value={r.is_sent} /> },
    { header: "Link", render: (r) => <YesNo value={r.is_new_sent === 1 || r.is_new_sent === "1" ? "yes" : "no"} /> },
    {
      header: "تعديل",
      render: (r) => (
        <button
          type="button"
          title="تعديل"
          onClick={() => {
            setEditForm({ name: r.name ?? "", mobile: r.mobile ?? "", users_count: String(r.users_count ?? "") });
            setDialog({ kind: "edit", row: r });
          }}
          className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-primary hover:text-white cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>
      ),
    },
    {
      header: "التحكم",
      render: (r) => (
        <button
          type="button"
          title="التحكم"
          onClick={() => setDialog({ kind: "rowMenu", row: r })}
          className="p-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white cursor-pointer"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>
      ),
    },
  ];

  const typeButtons = (onPick: (t: MediaType) => void) => (
    <div className="grid grid-cols-3 gap-2">
      {MEDIA_TYPES.map((t) => (
        <Button key={t.value} variant="outline" disabled={run.isPending} onClick={() => onPick(t.value)}>
          {t.label}
        </Button>
      ))}
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
          <Select
            label="حالة الدعوة"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as SendStatusFilter);
              setPage(1);
            }}
            options={SEND_STATUS_FILTERS}
          />
          <Select
            label="حالة QR"
            value={qrSent}
            onChange={(e) => {
              setQrSent(e.target.value as QrSentFilter);
              setPage(1);
            }}
            options={[
              { value: "", label: "الكل" },
              { value: "true", label: "تم إرسال QR" },
              { value: "false", label: "لم يتم إرسال QR" },
            ]}
          />
          <Input
            label="بحث"
            placeholder="بحث بالاسم أو الجوال..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {selectedIds.length > 0 && (
            <>
              {!isScan && (
                <>
                  <Button size="sm" leftIcon={<Send className="w-4 h-4" />} onClick={() => setDialog({ kind: "pickType", title: "إرسال بالتصميم القديم", run: (t) => sendEventsService.sendNewFormat(eventId, t, false, selectedUsers) })}>
                    التصميم القديم ({selectedIds.length})
                  </Button>
                  <Button size="sm" leftIcon={<Sparkles className="w-4 h-4" />} onClick={() => setDialog({ kind: "pickType", title: "إرسال بالتصميم الجديد", run: (t) => sendEventsService.sendNewFormat(eventId, t, true, selectedUsers) })}>
                    التصميم الجديد
                  </Button>
                  <Button size="sm" leftIcon={<Send className="w-4 h-4" />} onClick={() => needSelection() && sendAttendance(ids())}>
                    رسالة تأكيد
                  </Button>
                  <Button size="sm" variant="secondary" leftIcon={<Send className="w-4 h-4" />} onClick={() => needPhone() && setDialog({ kind: "pickType", title: "إرسال Meta", run: (t) => sendEventsService.sendMeta(eventId, t, phoneSettingId, selectedUsers) })}>
                    إرسال Meta
                  </Button>
                  <Button size="sm" variant="secondary" leftIcon={<Link2 className="w-4 h-4" />} onClick={() => needPhone() && setDialog({ kind: "pickType", title: "إرسال دعوة بالرابط", run: (t) => sendEventsService.sendLinkInvitation(t, phoneSettingId, ids()) })}>
                    دعوة بالرابط
                  </Button>
                  <Button size="sm" variant="secondary" leftIcon={<MessageSquare className="w-4 h-4" />} onClick={() => setDialog({ kind: "pickMode", action: "custom" })}>
                    رسالة مخصصة
                  </Button>
                  <Button size="sm" variant="secondary" leftIcon={<Send className="w-4 h-4" />} onClick={() => setDialog({ kind: "customMedia" })}>
                    عروض وخصومات
                  </Button>
                </>
              )}
              <Button size="sm" variant="secondary" leftIcon={<Gift className="w-4 h-4" />} onClick={() => setDialog({ kind: "pickMode", action: "congratulation" })}>
                تهنئة
              </Button>
              <Button size="sm" variant="secondary" leftIcon={<Gift className="w-4 h-4" />} onClick={() => needPhone() && exec(() => sendEventsService.sendWedding(ids() as number[], phoneSettingId), "✅ تم إرسال رسالة الزفاف بنجاح", true)}>
                💒 رسالة زفاف
              </Button>
              <Button size="sm" variant="secondary" leftIcon={<Bell className="w-4 h-4" />} onClick={() => needPhone() && setDialog({ kind: "pickMode", action: "remember" })}>
                تذكير
              </Button>
              <Button size="sm" variant="secondary" leftIcon={<BellRing className="w-4 h-4" />} onClick={() => setDialog({ kind: "imageReminder", ids: ids() as number[], bulk: true })}>
                التذكير بالصورة
              </Button>
              {!isScan && (
                <>
                  <Button size="sm" variant="danger" leftIcon={<Trash2 className="w-4 h-4" />} onClick={() => setDialog({ kind: "delete" })}>
                    حذف
                  </Button>
                  <Button size="sm" variant="ghost" onClick={resetSelection}>
                    إلغاء التحديد
                  </Button>
                </>
              )}
            </>
          )}
          {users.length > 0 && (
            <Button size="sm" variant="outline" className="ms-auto" isLoading={exportMutation.isPending} leftIcon={<FileSpreadsheet className="w-4 h-4 text-emerald-600" />} onClick={() => exportMutation.mutate()}>
              تحميل Excel
            </Button>
          )}
        </div>
      </div>

      <DataTable
        data={users}
        columns={columns}
        meta={listQuery.data?.meta}
        onPageChange={setPage}
        isLoading={listQuery.isLoading || run.isPending}
        keyExtractor={(u) => u.id}
        selectable
        selectedIds={selectedIds}
        onSelectionChange={onSelectionChange}
      />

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
            {dialog.available > 0 ? (
              <>
                <p className="text-sm">العدد المتاح: <b>{dialog.available}</b></p>
                <Select
                  value={String(count)}
                  onChange={(e) => setCount(Number(e.target.value))}
                  options={Array.from({ length: dialog.available }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))}
                />
              </>
            ) : (
              <Input label="العدد" type="number" min={1} value={count} onChange={(e) => setCount(Math.max(1, Number(e.target.value)))} />
            )}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={close}>إلغاء</Button>
              <Button isLoading={run.isPending} onClick={() => exec(() => dialog.run(count))}>تأكيد</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={dialog?.kind === "pickType"} onClose={close} title={dialog?.kind === "pickType" ? dialog.title : ""} maxWidthClass="max-w-sm">
        {dialog?.kind === "pickType" && typeButtons((t) => exec(() => dialog.run(t), "تم الإرسال بنجاح ✅", true))}
      </Modal>

      <Modal
        isOpen={dialog?.kind === "status"}
        onClose={close}
        title={dialog?.kind === "status" ? `تغيير حالة — ${dialog.row.name}` : ""}
        maxWidthClass="max-w-sm"
      >
        {dialog?.kind === "status" && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500">
              الحالة الحالية:{" "}
              <span className={cn("font-bold", USER_STATUS[dialog.row.status ?? ""]?.className)}>
                {STATUS_OPTIONS.find((o) => o.value === dialog.row.status)?.label ?? dialog.row.status ?? "-"}
              </span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              {STATUS_OPTIONS.map((o) => (
                <Button
                  key={o.value}
                  variant="outline"
                  disabled={run.isPending || dialog.row.status === o.value}
                  onClick={() => exec(() => sendEventsService.changeStatus(dialog.row.id, o.value), "تم تغيير الحالة بنجاح ✅")}
                  className={o.className}
                >
                  {o.label}
                </Button>
              ))}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={dialog?.kind === "imageReminder"}
        onClose={close}
        title={dialog?.kind === "imageReminder" ? `التذكير بالصورة${dialog.name ? ` — ${dialog.name}` : ""}` : ""}
        maxWidthClass="max-w-sm"
      >
        {dialog?.kind === "imageReminder" && (
          <ImageReminderForm
            count={dialog.ids.length}
            isPending={run.isPending}
            onCancel={close}
            onSubmit={(at) => exec(() => sendEventsService.sendImageReminders(dialog.ids, at), undefined, Boolean(dialog.bulk))}
          />
        )}
      </Modal>

      <Modal
        isOpen={dialog?.kind === "remember"}
        onClose={close}
        title={dialog?.kind === "remember" ? `تذكير${dialog.name ? ` — ${dialog.name}` : ""}` : ""}
        maxWidthClass="max-w-lg"
      >
        {dialog?.kind === "remember" && (
          <DateReminderForm
            count={dialog.ids.length}
            isPending={run.isPending}
            onSubmit={(v) => {
              if (!needPhone()) return;
              exec(
                () =>
                  sendEventsService.sendReminder({
                    eventId,
                    mode: dialog.mode,
                    ...v,
                    phoneSettingId,
                    // the legacy page attached the event's own file (Item.file)
                    fileUrl: listQuery.data?.item?.file,
                    ids: dialog.ids,
                  }),
                "تم إرسال التذكير بنجاح ✅",
                Boolean(dialog.bulk)
              );
            }}
          />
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
                  if (dialog.action === "custom") { setDialog({ kind: "customMessage", mode }); return; }
                  if (dialog.action === "remember") {
                    setDialog({ kind: "remember", mode, ids: dialog.ids ?? (ids() as number[]), name: dialog.name, bulk: !dialog.ids });
                    return;
                  }
                  if (!needPhone()) return;
                  exec(() => sendEventsService.sendCongratulations(eventId, mode, phoneSettingId, ids() as number[]), "تم إرسال التهنئة بنجاح ✅", true);
                }}
              >
                {mode === "old" ? "إرسال قديم" : "إرسال جديد"}
              </Button>
            ))}
          </div>
        )}
      </Modal>

      <Modal isOpen={dialog?.kind === "customMessage"} onClose={close} title="رسالة مخصصة" maxWidthClass="max-w-lg">
        {dialog?.kind === "customMessage" && (
          <div className="space-y-4">
            <Select label="نوع الملف" value={mediaType} onChange={(e) => setMediaType(e.target.value as MediaType)} options={MEDIA_TYPES} />
            <Textarea label="نص الرسالة" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
            <FileUploadField label="ملف جديد (اختياري — بدونه يُستخدم ملف المناسبة)" accept="image/*,video/*,application/pdf" file={file} onChange={setFile} maxSizeMB={20} />
            <div className="flex justify-end">
              <Button
                isLoading={run.isPending}
                onClick={() => {
                  if (!text.trim()) { toast.error("اكتب الرسالة"); return; }
                  if (!needPhone() || !needSelection()) return;
                  exec(
                    () => sendEventsService.sendCustomMessage({ eventId, mode: dialog.mode, type: mediaType, phoneSettingId, message: text, file, users: selectedUsers }),
                    "تم إرسال الرسالة بنجاح ✅",
                    true
                  );
                }}
              >
                إرسال ({selectedIds.length})
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={dialog?.kind === "customMedia"} onClose={close} title="عروض وخصومات (وسائط مخصصة)" maxWidthClass="max-w-lg">
        {dialog?.kind === "customMedia" && (
          <div className="space-y-4">
            <Select
              label="نوع الوسائط"
              value={mediaType}
              onChange={(e) => {
                setMediaType(e.target.value as MediaType);
                setFile(null);
              }}
              options={[
                { value: "image", label: "صورة (PNG فقط)" },
                { value: "video", label: "فيديو (MP4 فقط)" },
                { value: "pdf", label: "مستند (PDF فقط)" },
              ]}
            />
            <FileUploadField
              label="الملف"
              accept={mediaType === "image" ? "image/png" : mediaType === "video" ? "video/mp4" : "application/pdf"}
              file={file}
              onChange={setFile}
              maxSizeMB={50}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {params.map((v, i) => (
                <Input key={i} label={`param${i + 1}`} value={v} onChange={(e) => setParams(params.map((p, j) => (j === i ? e.target.value : p)))} />
              ))}
            </div>
            <div className="flex justify-end">
              <Button
                isLoading={run.isPending}
                onClick={() => {
                  if (!needSelection()) return;
                  const err = validateCustomMediaFile(file, mediaType);
                  if (err) { toast.error(err); return; }
                  const empty = params.findIndex((p) => !p.trim());
                  if (empty >= 0) { toast.error(`حقل المعامل ${empty + 1} (param${empty + 1}) إلزامي ولا يمكن تركه فارغاً`); return; }
                  exec(() => sendEventsService.sendCustomMedia(mediaType, file!, ids() as number[], params), "تم إرسال رسالة الوسائط المخصصة بنجاح ✅", true);
                }}
              >
                إرسال ({selectedIds.length})
              </Button>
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
                  if (!text.trim()) { toast.error(dialog.mode === "congrats" ? "يجب كتابة رسالة التهنئة ⚠️" : "يجب كتابة رسالة ⚠️"); return; }
                  exec(() =>
                    dialog.mode === "congrats"
                      ? sendEventsService.congratulate(dialog.row.id, text.trim())
                      : sendEventsService.apologize(dialog.row.id, text.trim())
                  );
                }}
              >
                إرسال الآن
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={dialog?.kind === "edit"} onClose={close} title="تعديل بيانات المدعو" maxWidthClass="max-w-md">
        {dialog?.kind === "edit" && (
          <div className="space-y-3">
            <Input label="الاسم" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
            <Input label="الجوال" dir="ltr" value={editForm.mobile} onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })} />
            <Input label="العدد" type="number" min={1} value={editForm.users_count} onChange={(e) => setEditForm({ ...editForm, users_count: e.target.value })} />
            <div className="flex justify-end">
              <Button isLoading={run.isPending} onClick={() => exec(() => sendEventsService.updateUser(dialog.row.id, editForm), "تم تحديث البيانات بنجاح ✅")}>
                حفظ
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
        onConfirm={() => exec(() => sendEventsService.deleteUsers(selectedIds), "تم حذف المستخدمين بنجاح", true)}
      />
    </div>
  );
};
