"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LIVE_STATUS_QUERY } from "@/lib/queryClient";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  Bell,
  BellRing,
  FileSpreadsheet,
  Gift,
  Link2,
  MessageSquare,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCrossPageSelection } from "@/hooks/useCrossPageSelection";
import { useDebounce } from "@/hooks/useDebounce";
import { eventsService } from "@/services/events.service";
import {
  EVENT_REPORTS_KEYS,
  REPORT_STATUS_FILTERS,
  eventReportsService,
  failedSendError,
  type ReportBulkAction,
  type ReportKindConfig,
  type ReportUser,
} from "@/services/eventReports.service";
import { SEND_EVENTS_KEYS, sendEventsService, type MediaType, type SendingMode } from "@/services/sendEvents.service";
import { parseApiError } from "@/utils/apiError";
import { exportToExcel } from "@/utils/excelExport";
import { cn } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { FileUploadField } from "@/components/ui/FileUploadField";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { DateReminderForm, ImageReminderForm } from "@/components/events/reminders/ReminderForms";

/** Guest invitation `status` values (change_status_event_users) → label + badge colour */
const INVITE_STATUS: Record<string, { label: string; className: string }> = {
  hold: { label: "انتظار", className: "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-200" },
  sent: { label: "تم الإرسال", className: "bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300" },
  delivered: { label: "تم التسليم", className: "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300" },
  read: { label: "تمت القراءة", className: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" },
  attend: { label: "تأكيد الحضور", className: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300" },
  "not-attend": { label: "اعتذار", className: "bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300" },
  failed: { label: "فشل", className: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300" },
  "failed-v2": { label: "فشل", className: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300" },
};

const MEDIA_TYPES: Array<{ value: MediaType; label: string }> = [
  { value: "image", label: "🖼️ صورة" },
  { value: "video", label: "🎥 فيديو" },
  { value: "pdf", label: "📄 PDF" },
];

type Dialog =
  | { kind: "confirm"; title: string; message: string; success: string; run: () => Promise<unknown> }
  | { kind: "pickType"; title: string; run: (t: MediaType) => Promise<unknown> }
  | { kind: "pickMode"; then: "custom" | "congratulation" | "remember" }
  | { kind: "custom"; mode: SendingMode }
  | { kind: "remember"; mode: SendingMode }
  | { kind: "imageReminder" }
  | { kind: "delete" };

const yes = (v: unknown) => v === "yes" || v === 1 || v === "1" || v === true;

/**
 * One events report card (legacy CradRouteItems/<Card>.jsx): checkbox table + the card's own bulk actions.
 * Like the legacy TableEffSearchpage, bulk buttons are hidden for scan_employee.
 */
export const EventReportUsersView: React.FC<{ eventId: string; cfg: ReportKindConfig; label: string }> = ({
  eventId,
  cfg,
  label,
}) => {
  const { role } = useAuth();
  // legacy CradRouteItems pages had no role checks; only failed-sent-messages was admin/employee
  const canBulk = cfg.path !== "faild_users" || role !== "scan_employee";
  const queryClient = useQueryClient();
  const has = (a: ReportBulkAction) => canBulk && cfg.bulk.includes(a);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 400);
  // Invitation-status filter (several can be on; none = everyone)
  const statusOptions = cfg.statusFilter === false ? [] : REPORT_STATUS_FILTERS.filter((f) => !cfg.hiddenStatusFilters?.includes(f.key));
  const [statusKeys, setStatusKeys] = useState<string[]>([]);
  const statuses = REPORT_STATUS_FILTERS.filter((f) => statusKeys.includes(f.key)).flatMap((f) => f.values);
  const toggleStatus = (key: string | null) => {
    setStatusKeys((cur) => (key === null ? [] : cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]));
    setPage(1);
  };
  const [phoneSettingId, setPhoneSettingId] = useState("");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [editing, setEditing] = useState<{ id: number; mobile: string } | null>(null);

  const [text, setText] = useState("");
  const [mediaType, setMediaType] = useState<MediaType>("image");
  const [file, setFile] = useState<File | null>(null);

  const listQuery = useQuery({
    queryKey: EVENT_REPORTS_KEYS.list(cfg.path, eventId, page, debounced, statuses),
    queryFn: () => eventReportsService.getList(cfg, eventId, page, debounced, statuses),
    ...LIVE_STATUS_QUERY,
  });
  const needsPhone = cfg.bulk.some((a) =>
    ["meta", "attendanceConfirm", "linkInvitation", "custom", "congratulation", "remember", "wedding", "failTemplate"].includes(a)
  );
  const phonesQuery = useQuery({
    queryKey: ["send-broadcast", "phones"],
    queryFn: eventsService.getEventFormLists,
    enabled: needsPhone && canBulk,
  });

  const rows = useMemo(() => listQuery.data?.data ?? [], [listQuery.data]);
  // Selection survives paging/search: bulk actions get every selected row, not just this page's
  const { selectedIds, selectedRows: selected, onSelectionChange, clearSelection } = useCrossPageSelection(rows);
  const ids = () => selected.map((r) => r.id);

  const close = () => {
    setDialog(null);
    setText("");
    setFile(null);
    setMediaType("image");
  };

  const run = useMutation({
    mutationFn: async ({ fn }: { fn: () => Promise<unknown>; success: string; keepSelection?: boolean }) => fn(),
    onSuccess: (res, { success, keepSelection }) => {
      toast.success((res as { message?: string } | undefined)?.message || success);
      if (!keepSelection) clearSelection();
      close();
      setEditing(null);
      void queryClient.invalidateQueries({ queryKey: ["event-reports"] });
      void queryClient.invalidateQueries({ queryKey: ["events"] });
    },
    onError: (err) => toast.error(parseApiError(err, "فشل الإرسال").message),
  });
  const exec = (fn: () => Promise<unknown>, success: string, keepSelection = false) => run.mutate({ fn, success, keepSelection });

  const exportMutation = useMutation({
    mutationFn: () => eventReportsService.getExport(cfg.exportPath!, eventId),
    onSuccess: (data) => {
      if (data.length === 0) {
        toast.error("لا توجد بيانات لتصديرها");
        return;
      }
      return exportToExcel({
        data,
        ...(cfg.columns === "failed"
          ? {
              // فشل الإرسال: why each message failed, as in the table
              fileName: `event_${eventId}_failed_users`,
              sheetName: "Failed",
              columns: [
                { header: "Name", accessor: (u: ReportUser) => u.name },
                { header: "Mobile", accessor: (u: ReportUser) => u.mobile || "N/A" },
                { header: "users_count", accessor: (u: ReportUser) => u.users_count },
                { header: "Status", accessor: (u: ReportUser) => u.status ?? "" },
                { header: "Error", accessor: (u: ReportUser) => failedSendError(u.log) },
              ],
            }
          : {
              fileName: `event_${eventId}_users`,
              sheetName: "Users",
              columns: [
                { header: "Name", accessor: (u: ReportUser) => u.name },
                { header: "Mobile", accessor: (u: ReportUser) => u.mobile || "N/A" },
                { header: "ScanCount", accessor: (u: ReportUser) => u.scan_count },
                { header: "users_count", accessor: (u: ReportUser) => u.users_count },
                { header: "accept_count", accessor: (u: ReportUser) => u.accept_count },
              ],
            }),
      });
    },
    onError: (err) => toast.error(parseApiError(err, "حدث خطأ أثناء تنزيل الملف").message),
  });

  /**
   * The event's file for "تذكير" (file2), as the send tab sends it: this report's own Item.file, else the one from
   * GET /admin/events/:id/send-events (these report endpoints may not return Item, which sent the reminder without it).
   */
  const reminderFile = async (): Promise<string | null> => {
    const own = listQuery.data?.item?.file;
    if (own) return own;
    const filters = { page: 1 };
    const sendPage = await queryClient.fetchQuery({
      queryKey: SEND_EVENTS_KEYS.list(eventId, filters),
      queryFn: () => sendEventsService.getList(eventId, filters),
      staleTime: 60_000,
    });
    return sendPage.item?.file ?? null;
  };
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

  // ─── Columns ────────────────────────────────────────────────────────────
  const counts: ColumnDef<ReportUser> = {
    header: "رقم الحضور",
    render: (r) => (
      <div className="flex flex-wrap gap-1 text-xs">
        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700">المسجلين: {r.users_count ?? 0}</span>
        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">دخول: {r.scan_count ?? 0}</span>
        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-600">المقبول: {r.accept_count ?? 0}</span>
      </div>
    ),
  };
  const editCol: ColumnDef<ReportUser> = {
    header: "تعديل الرقم",
    render: (r) =>
      editing?.id === r.id ? (
        <div className="flex items-center gap-1">
          <input
            dir="ltr"
            value={editing.mobile}
            onChange={(e) => setEditing({ id: r.id, mobile: e.target.value })}
            className="w-32 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-600 bg-transparent text-xs"
          />
          <Button size="sm" isLoading={run.isPending} onClick={() => exec(() => eventReportsService.updateMobile(r, editing.mobile), "تم تحديث الرقم", true)}>
            حفظ
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>إلغاء</Button>
        </div>
      ) : (
        <Button size="sm" variant="outline" onClick={() => setEditing({ id: r.id, mobile: r.mobile ?? "" })}>تعديل</Button>
      ),
  };

  const columns: ColumnDef<ReportUser>[] = (() => {
    const base: ColumnDef<ReportUser>[] = [
      { header: "الاسم", accessorKey: "name" },
      { header: "الهاتف", render: (r) => <span dir="ltr">{r.mobile}</span> },
    ];
    if (cfg.columns === "failed") {
      return [
        ...base,
        { header: "الحالة", render: (r) => <span className="text-xs font-bold text-red-600">{r.status ?? "-"}</span> },
        { header: "تفاصيل الخطأ", render: (r) => <span className="text-xs text-slate-500">{failedSendError(r.log)}</span> },
        ...(canBulk
          ? [
              {
                header: "الإجراءات",
                render: (r: ReportUser) => (
                  <div className="flex flex-wrap gap-1">
                    <Button size="sm" variant="outline" leftIcon={<RefreshCw className="w-3.5 h-3.5" />} onClick={() => exec(() => eventReportsService.sendInviteUtility(eventId, [r]), "تم إعادة الإرسال بنجاح")}>
                      إعادة الإرسال
                    </Button>
                    <Button size="sm" variant="outline" leftIcon={<AlertTriangle className="w-3.5 h-3.5" />} onClick={() => needPhone() && exec(() => eventReportsService.sendFailTemplate([r.id], phoneSettingId), "✅ تم إرسال رسالة الفشل بنجاح")}>
                      رسالة الفشل
                    </Button>
                    <Button size="sm" variant="outline" leftIcon={<Gift className="w-3.5 h-3.5" />} onClick={() => needPhone() && exec(() => sendEventsService.sendWedding([r.id], phoneSettingId), "✅ تم إرسال رسالة الزفاف بنجاح")}>
                      زفاف
                    </Button>
                  </div>
                ),
              },
            ]
          : []),
      ];
    }
    if (cfg.columns === "webChat") {
      return [...base, { header: "تاريخ الحضور", render: (r) => r.created_at?.replace("T", " ").split(".")[0] ?? "-" }, counts];
    }
    if (cfg.columns === "remember") {
      return [
        ...base,
        // the number the invitation was sent from
        { header: "رقم الإرسال", render: (r) => (r.phone_number ? <span dir="ltr">{r.phone_number}</span> : "-") },
        { header: "عدد المدعوين", render: (r) => r.users_count ?? 0 },
        { header: "الحالة", render: (r) => (r.scan === "yes" ? "تم الحضور" : "لم يتم الحضور") },
        { header: "موعد التذكير", render: (r) => r.remeber_at || r.remember_at || "-" },
      ];
    }
    return [
      ...base,
      ...(cfg.editMobile && canBulk ? [editCol] : []),
      counts,
      { header: "وقت الحضور", render: (r) => r.scan_at?.[0]?.replace("T", " ").split(".")[0] || "-" },
      { header: "qr_sent", render: (r) => <span className={cn("text-xs font-bold", yes(r.qr_sent) ? "text-green-600" : "text-slate-400")}>{r.qr_sent ?? "-"}</span> },
      { header: "is_sent", render: (r) => <span className={cn("text-xs font-bold", yes(r.is_sent) ? "text-green-600" : "text-slate-400")}>{r.is_sent ?? "-"}</span> },
      {
        header: "الحالة",
        render: (r) => {
          // legacy reports showed the guest's `status` from the API in this column; attendance (scan) stays under it
          const raw = r.status ? String(r.status) : "";
          const st = raw ? INVITE_STATUS[raw] : undefined;
          return (
            <div className="flex flex-col items-start gap-1">
              {raw && (
                <span className={cn("px-2 py-0.5 rounded-md text-[11px] font-bold whitespace-nowrap", st?.className ?? "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-200")}>
                  {st?.label ?? raw}
                </span>
              )}
              <span className={cn("text-xs font-bold whitespace-nowrap", r.scan === "yes" ? "text-emerald-600" : "text-slate-400")}>
                {r.scan === "yes" ? "تم الحضور" : "لم يتم الحضور"}
              </span>
            </div>
          );
        },
      },
    ];
  })();

  const typePicker = (onPick: (t: MediaType) => void) => (
    <div className="grid grid-cols-3 gap-2">
      {MEDIA_TYPES.map((t) => (
        <Button key={t.value} variant="outline" disabled={run.isPending} onClick={() => onPick(t.value)}>
          {t.label}
        </Button>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        {needsPhone && canBulk && (
          <div className="w-full sm:w-72">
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
        )}
        <div className="w-full sm:w-72">
          <Input
            label={`بحث في ${label}`}
            placeholder="بحث بالاسم أو الجوال..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        {cfg.exportPath && rows.length > 0 && (
          <Button variant="outline" className="ms-auto" isLoading={exportMutation.isPending} leftIcon={<FileSpreadsheet className="w-4 h-4 text-emerald-600" />} onClick={() => exportMutation.mutate()}>
            تحميل Excel
          </Button>
        )}
      </div>

      {statusOptions.length > 0 && (
        <div role="group" aria-label="تصفية حسب حالة الدعوة" className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">حالة الدعوة:</span>
          <button
            type="button"
            aria-pressed={statusKeys.length === 0}
            onClick={() => toggleStatus(null)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-bold transition-colors cursor-pointer",
              statusKeys.length === 0
                ? "border-primary bg-primary text-white"
                : "border-slate-200 text-slate-600 hover:border-primary/50 dark:border-slate-700 dark:text-slate-300"
            )}
          >
            الكل
          </button>
          {statusOptions.map((f) => {
            const on = statusKeys.includes(f.key);
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={on}
                onClick={() => toggleStatus(f.key)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-bold transition-colors cursor-pointer",
                  on
                    ? cn("border-transparent ring-2 ring-primary/40", INVITE_STATUS[f.key]?.className)
                    : "border-slate-200 text-slate-600 hover:border-primary/50 dark:border-slate-700 dark:text-slate-300"
                )}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      )}

      {canBulk && selectedIds.length > 0 && (
        <div className="flex flex-wrap gap-2 p-3 rounded-2xl bg-primary/5 border border-primary/20">
          <span className="text-sm font-bold text-primary self-center">المحدد: {selectedIds.length}</span>
          {has("meta") && (
            <Button size="sm" leftIcon={<Send className="w-4 h-4" />} onClick={() => needPhone() && open({ kind: "pickType", title: "إرسال Meta", run: (t) => sendEventsService.sendMeta(eventId, t, phoneSettingId, selected) })}>
              Meta
            </Button>
          )}
          {has("newFormat") && (
            <>
              <Button size="sm" variant="secondary" leftIcon={<Send className="w-4 h-4" />} onClick={() => open({ kind: "pickType", title: "إرسال بالتصميم القديم", run: (t) => sendEventsService.sendNewFormat(eventId, t, false, selected) })}>
                التصميم القديم
              </Button>
              <Button size="sm" variant="secondary" leftIcon={<Sparkles className="w-4 h-4" />} onClick={() => open({ kind: "pickType", title: "إرسال بالتصميم الجديد", run: (t) => sendEventsService.sendNewFormat(eventId, t, true, selected) })}>
                التصميم الجديد
              </Button>
            </>
          )}
          {has("attendanceConfirm") && (
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<Send className="w-4 h-4" />}
              onClick={() =>
                needPhone() &&
                open({
                  kind: "confirm",
                  title: "تأكيد إرسال رسالة التأكيد",
                  message: `هل تريد إرسال دعوة تأكيد الحضور إلى ${selected.length} مدعو؟`,
                  success: "تم إرسال رسالة التأكيد بنجاح",
                  run: () => sendEventsService.sendAttendanceConfirmation(ids(), phoneSettingId),
                })
              }
            >
              رسالة تأكيد
            </Button>
          )}
          {has("linkInvitation") && (
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<Link2 className="w-4 h-4" />}
              onClick={() =>
                needPhone() && open({ kind: "pickType", title: "إرسال دعوة بالرابط", run: (t) => sendEventsService.sendLinkInvitation(t, phoneSettingId, ids()) })
              }
            >
              دعوة بالرابط
            </Button>
          )}
          {has("custom") && (
            <Button size="sm" variant="secondary" leftIcon={<MessageSquare className="w-4 h-4" />} onClick={() => open(cfg.customFixedMode ? { kind: "custom", mode: cfg.customFixedMode } : { kind: "pickMode", then: "custom" })}>
              رسالة مخصصة
            </Button>
          )}
          {has("remember") && (
            <Button size="sm" variant="secondary" leftIcon={<Bell className="w-4 h-4" />} onClick={() => open({ kind: "pickMode", then: "remember" })}>
              تذكير
            </Button>
          )}
          {has("imageReminder") && (
            <Button size="sm" variant="secondary" leftIcon={<BellRing className="w-4 h-4" />} onClick={() => open({ kind: "imageReminder" })}>
              التذكير بالصورة
            </Button>
          )}
          {has("congratulation") && (
            <Button size="sm" variant="secondary" leftIcon={<Gift className="w-4 h-4" />} onClick={() => open({ kind: "pickMode", then: "congratulation" })}>
              تهنئة
            </Button>
          )}
          {has("wedding") && (
            <Button size="sm" variant="secondary" leftIcon={<Gift className="w-4 h-4" />} onClick={() => needPhone() && exec(() => sendEventsService.sendWedding(ids(), phoneSettingId), "✅ تم إرسال رسالة الزفاف بنجاح")}>
              💒 رسالة زفاف
            </Button>
          )}
          {has("failTemplate") && (
            <Button size="sm" variant="secondary" leftIcon={<AlertTriangle className="w-4 h-4" />} onClick={() => needPhone() && exec(() => eventReportsService.sendFailTemplate(ids(), phoneSettingId), "✅ تم إرسال رسالة الفشل بنجاح")}>
              رسالة الفشل
            </Button>
          )}
          {has("delete") && (
            <Button size="sm" variant="danger" leftIcon={<Trash2 className="w-4 h-4" />} onClick={() => open({ kind: "delete" })}>
              حذف
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => clearSelection()}>إلغاء التحديد</Button>
        </div>
      )}

      {listQuery.isError ? (
        <ErrorFallback error={listQuery.error} onRetry={() => void listQuery.refetch()} />
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          meta={listQuery.data?.meta}
          onPageChange={setPage}
          isLoading={listQuery.isLoading || run.isPending}
          keyExtractor={(r) => r.id}
          selectable={canBulk && cfg.bulk.length > 0}
          selectedIds={selectedIds}
          onSelectionChange={onSelectionChange}
        />
      )}

      {/* ─── Dialogs ─── */}
      <Modal isOpen={dialog?.kind === "confirm"} onClose={close} title={dialog?.kind === "confirm" ? dialog.title : ""} maxWidthClass="max-w-sm">
        {dialog?.kind === "confirm" && (
          <div className="space-y-4">
            <p className="text-sm">{dialog.message}</p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={close}>إلغاء</Button>
              <Button isLoading={run.isPending} onClick={() => exec(dialog.run, dialog.success)}>تأكيد</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={dialog?.kind === "pickType"} onClose={close} title={dialog?.kind === "pickType" ? dialog.title : ""} maxWidthClass="max-w-sm">
        {dialog?.kind === "pickType" && typePicker((t) => exec(() => dialog.run(t), "تم الإرسال بنجاح"))}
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
                  if (dialog.then === "remember") return setDialog({ kind: "remember", mode });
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

      <Modal isOpen={dialog?.kind === "remember"} onClose={close} title="رسالة تذكير" maxWidthClass="max-w-lg">
        {dialog?.kind === "remember" && (
          <DateReminderForm
            count={selectedIds.length}
            isPending={run.isPending}
            onSubmit={(v) => {
              if (!needPhone()) return;
              exec(
                () =>
                  reminderFile().then((fileUrl) =>
                    sendEventsService.sendReminder({
                      eventId,
                      mode: dialog.mode,
                      ...v,
                      phoneSettingId,
                      fileUrl,
                      ids: ids(),
                    })
                  ),
                "تم إرسال التذكير بنجاح"
              );
            }}
          />
        )}
      </Modal>

      <Modal isOpen={dialog?.kind === "imageReminder"} onClose={close} title="التذكير بالصورة" maxWidthClass="max-w-sm">
        {dialog?.kind === "imageReminder" && (
          <ImageReminderForm
            count={selectedIds.length}
            isPending={run.isPending}
            onCancel={close}
            onSubmit={(at) => exec(() => sendEventsService.sendImageReminders(ids(), at), "تمت جدولة التذكير بالصورة بنجاح")}
          />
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
