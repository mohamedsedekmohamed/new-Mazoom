"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { LIVE_STATUS_QUERY } from "@/lib/queryClient";
import { BarChart3, FileSpreadsheet, X } from "lucide-react";
import { EVENTS_KEYS, eventsService } from "@/services/events.service";
import { GUESTS_KEYS, guestsService } from "@/services/guests.service";
import type { CustomEventReport, EventUserItem, StandardEventReport } from "@/types";
import { exportToExcel } from "@/utils/excelExport";
import { cn } from "@/utils/helpers";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input } from "@/components/ui/Input";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EventReportUsersView } from "@/components/events/report/EventReportUsersView";
import { EventReportMessagesView, EventReportVoicesView } from "@/components/events/report/EventReportMessagesView";
import { EVENT_MESSAGE_KINDS, EVENT_REPORT_KINDS, type EventMessageKind } from "@/services/eventReports.service";

interface StatCardDef {
  label: string;
  value: number | string;
  drilldownPath?: string;
  /** Private invitations: legacy cards navigated to dedicated sub-pages (Report.jsx `link`) */
  href?: string;
}

export const ReportsTab: React.FC<{ eventId: string; isCustom?: boolean }> = ({
  eventId,
  isCustom = false,
}) => {
  const { role } = useAuth();
  const [selectedReport, setSelectedReport] = useState<{
    path: string;
    label: string;
  } | null>(null);
  const [drillPage, setDrillPage] = useState(1);
  const [drillSearch, setDrillSearch] = useState("");
  // Page of the "all guests" table shown when no report card is selected
  const [basePage, setBasePage] = useState(1);

  const reportQuery = useQuery({
    queryKey: EVENTS_KEYS.report(eventId, isCustom),
    queryFn: () =>
      isCustom
        ? eventsService.getPrivateEventReport(eventId)
        : eventsService.getEventReport(eventId),
    ...LIVE_STATUS_QUERY,
  });

  const baseUsersQuery = useQuery({
    queryKey: GUESTS_KEYS.eventUsers(eventId, basePage, "", isCustom),
    queryFn: () => guestsService.getEventUsers(eventId, basePage, "", isCustom),
    enabled: !selectedReport,
    // keep the current rows on screen while the next page loads
    placeholderData: keepPreviousData,
    ...LIVE_STATUS_QUERY,
  });

  /** Events cards with a dedicated legacy page (CradRouteItems/*) render their own view */
  const dedicatedView: React.ReactNode = (() => {
    if (isCustom || !selectedReport) return null;
    const cfg = EVENT_REPORT_KINDS[selectedReport.path];
    if (cfg) return <EventReportUsersView key={cfg.path} eventId={eventId} cfg={cfg} label={selectedReport.label} />;
    if (selectedReport.path in EVENT_MESSAGE_KINDS)
      return <EventReportMessagesView key={selectedReport.path} eventId={eventId} kind={selectedReport.path as EventMessageKind} />;
    if (selectedReport.path === "events/voice_msgs") return <EventReportVoicesView eventId={eventId} />;
    return null;
  })();

  const drilldownQuery = useQuery({
    queryKey: ["event-report-drilldown", selectedReport?.path, eventId, drillPage, drillSearch],
    queryFn: () =>
      eventsService.getReportDrilldown(selectedReport!.path, eventId, drillPage, drillSearch),
    enabled: Boolean(selectedReport?.path) && !dedicatedView,
    ...LIVE_STATUS_QUERY,
  });

  const statCards: StatCardDef[] = useMemo(() => {
    const raw = reportQuery.data;
    if (!raw) return [];
    if (isCustom) {
      const r = raw as CustomEventReport;
      const base = `/dashboard/privateinvitations/${eventId}`;
      return [
        { label: "إجمالي الحضور", value: r.visitors_count ?? 0 },
        { label: "إجمالي الـ QR", value: r.qr_count ?? 0, href: `${base}/qr_user` },
        { label: "أصحاب المناسبة", value: r.event_host ?? 0, href: `${base}/event_host` },
        { label: "رسائل التهنئة", value: r.congratulation_msg ?? 0, href: `${base}/congratulations` },
        { label: "رسائل الاعتذار", value: r.apologize_msg ?? 0, href: `${base}/apologize` },
        { label: "المعتذرين", value: r.apologize_count ?? 0, href: `${base}/apologize_count` },
        { label: "تأكيد الحضور", value: r.confirm_count ?? 0, href: `${base}/confirmation_count` },
        { label: "اللغة المفعلة", value: r.Item?.language === "ar" ? "العربية" : "English" },
        { label: "توقيت المناسبة", value: r.Item?.time || "--:--" },
        { label: "تهنئة صوتية", value: r.congratulation_voice ?? 0, href: `${base}/congratulationvoice` },
      ];
    }
    const r = raw as StandardEventReport;
    return [
      { label: "ضيوف المناسبة", value: r.invitees ?? 0, drilldownPath: "all-invited-users" },
      { label: "Qrcode", value: r.qr ?? 0, drilldownPath: "event-qr-details" },
      { label: "تأكيد الحضور", value: r.confirm_attend ?? 0, drilldownPath: "confirmed-event-details" },
      { label: "الاعتذار", value: r.apologize ?? 0, drilldownPath: "not-attend-event-details" },
      { label: "بانتظار الإرسال", value: r.waiting ?? 0, drilldownPath: "hold-event-details" },
      { label: "لم يتم التأكيد", value: r.not_confirm ?? 0, drilldownPath: "failed-event-details" },
      { label: "Send QR", value: r.send_Qr ?? 0, drilldownPath: "qr-sent-event-details" },
      { label: "تذكير", value: r.is_remember ?? 0, drilldownPath: "is_remember" },
      { label: "عدم التذكير", value: r.not_remember ?? 0, drilldownPath: "not_remeber_users" },
      { label: "رسائل التهنئة", value: r.congratulation_msgs ?? 0, drilldownPath: "congratulations-event-messages-details" },
      { label: "رسائل الاعتذار", value: r.apologize_msgs ?? 0, drilldownPath: "event-messages" },
      { label: "عدم الحضور", value: r.not_attend ?? 0, drilldownPath: "non-attendance-event-details" },
      { label: "تأكيد الويب", value: r.confirm_web_users ?? 0, drilldownPath: "confirmed-users-web-chat" },
      // legacy CradRouteItems/EventHost.jsx: its own pages (list, guests, add/edit, import, chat, call)
      { label: "أصحاب الحدث", value: r.event_host ?? 0, href: `/dashboard/all-event/info/${eventId}/event_host` },
      // legacy route failed-sent-messages/:id: admin + employee only
      { label: "فشل الإرسال", value: r.faild_send ?? 0, drilldownPath: role === "scan_employee" ? undefined : "faild_users" },
      { label: "تهنئة صوتية", value: r.congratulation_voice ?? 0, drilldownPath: "events/voice_msgs" },
    ];
  }, [reportQuery.data, isCustom, eventId, role]);

  const activeData = selectedReport ? drilldownQuery.data : baseUsersQuery.data;
  const rows = activeData?.data ?? [];
  const activeLoading = selectedReport ? drilldownQuery.isLoading : baseUsersQuery.isLoading;
  const activeError = selectedReport ? drilldownQuery.isError : baseUsersQuery.isError;
  const activeErrorObj = selectedReport ? drilldownQuery.error : baseUsersQuery.error;

  const columns: ColumnDef<EventUserItem>[] = [
    { header: "الاسم", accessorKey: "name" },
    { header: "الجوال", accessorKey: "mobile" },
    { header: "عدد الأشخاص", render: (r) => r.users_count ?? 1 },
    {
      header: "الحالة",
      render: (r) => (
        <StatusBadge
          status={r.is_accepted}
          trueLabel="مؤكد"
          falseLabel={r.is_refused ? "معتذر" : "قيد الانتظار"}
        />
      ),
    },
    {
      header: "الرسالة",
      render: (r) => r.message || "-",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-primary font-bold">
          <BarChart3 className="w-5 h-5" />
          <h2 className="text-lg text-slate-800 dark:text-white">
            تقارير المناسبة {selectedReport ? `— ${selectedReport.label}` : ""}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {selectedReport && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedReport(null);
                setBasePage(1);
              }}
              leftIcon={<X className="w-4 h-4" />}
            >
              العودة لكل المدعوين
            </Button>
          )}
          {!dedicatedView && rows.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                exportToExcel({
                  data: rows,
                  fileName: `event-${eventId}-${selectedReport?.path || "all"}`,
                  columns: [
                    { header: "الاسم", accessor: (r) => r.name },
                    { header: "الجوال", accessor: (r) => r.mobile },
                    { header: "العدد", accessor: (r) => r.users_count ?? 1 },
                    { header: "الرسالة", accessor: (r) => r.message || "" },
                  ],
                })
              }
              leftIcon={<FileSpreadsheet className="w-4 h-4 text-emerald-600" />}
            >
              تصدير التقرير Excel
            </Button>
          )}
        </div>
      </div>

      {statCards.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {statCards.map((stat) => {
            const isSelected = selectedReport?.path === stat.drilldownPath;
            if (stat.href) {
              return (
                <Link
                  key={stat.label}
                  href={stat.href}
                  className="rounded-2xl border p-4 text-center shadow-sm transition-all cursor-pointer hover:shadow-md hover:border-primary/50 bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700"
                >
                  <p className="text-xs mb-1 text-slate-400">{stat.label}</p>
                  <p className="text-xl font-extrabold text-primary">{stat.value}</p>
                </Link>
              );
            }
            return (
              <button
                key={stat.label}
                type="button"
                disabled={!stat.drilldownPath}
                onClick={() => {
                  if (!stat.drilldownPath) return;
                  setSelectedReport({ path: stat.drilldownPath, label: stat.label });
                  setDrillPage(1);
                  setDrillSearch("");
                }}
                className={cn(
                  "rounded-2xl border p-4 text-center shadow-sm transition-all",
                  stat.drilldownPath ? "cursor-pointer hover:shadow-md hover:border-primary/50" : "cursor-default",
                  isSelected
                    ? "bg-primary text-white border-primary"
                    : "bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700"
                )}
              >
                <p className={cn("text-xs mb-1", isSelected ? "text-white/80" : "text-slate-400")}>
                  {stat.label}
                </p>
                <p className={cn("text-xl font-extrabold", isSelected ? "text-white" : "text-primary")}>
                  {stat.value}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {dedicatedView}

      {selectedReport && !dedicatedView && (
        <div className="max-w-sm">
          <Input
            placeholder="بحث بالاسم أو الجوال داخل التقرير..."
            value={drillSearch}
            onChange={(e) => {
              setDrillSearch(e.target.value);
              setDrillPage(1);
            }}
          />
        </div>
      )}

      {dedicatedView ? null : activeError ? (
        <ErrorFallback
          error={activeErrorObj}
          onRetry={() =>
            void (selectedReport ? drilldownQuery.refetch() : baseUsersQuery.refetch())
          }
        />
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          meta={activeData?.meta}
          onPageChange={selectedReport ? setDrillPage : setBasePage}
          isLoading={activeLoading}
          keyExtractor={(r) => r.id}
        />
      )}
    </div>
  );
};
