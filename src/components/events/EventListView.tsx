"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  ArrowRightLeft,
  Calendar,
  Check,
  Copy,
  Edit2,
  ExternalLink,
  Eye,
  EyeOff,
  File as FileIcon,
  FileText,
  Image as ImageIcon,
  Lock,
  QrCode,
  RotateCcw,
  Trash2,
  UserCheck,
  Video,
  X,
} from "lucide-react";
import { ENV } from "@/constants/env";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/context/LocaleContext";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks/usePagination";
import { usePersistentState } from "@/hooks/usePersistentState";
import {
  EVENTS_KEYS,
  EVENT_SENDING_TYPES,
  EVENT_SENDING_TYPE_LABELS,
  eventSendingType,
  eventsService,
  type EventScope,
  type EventSendingType,
} from "@/services/events.service";
import type { EventItem, EventStatusTab } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { getUserDisplayName } from "@/utils/apiResponse";
import { exportToExcel } from "@/utils/excelExport";
import { cn, resolveMediaUrl } from "@/utils/helpers";
import { Badge } from "@/components/ui/Badge";
import { CrudHeader } from "@/components/ui/CrudHeader";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Modal } from "@/components/ui/Modal";

interface EventListViewProps {
  scope: EventScope;
  title: string;
  basePath: string;
}

const EVENT_TABS = ["upcoming", "current", "expired", "support", "deleted"] as const;

/** One section per send type (each on its own /admin/events/{type}/... addresses), plus every event on the old addresses */
type SendingTab = EventSendingType | "all";
const SENDING_TABS: readonly SendingTab[] = [...EVENT_SENDING_TYPES, "all"];
const SENDING_TAB_LABELS: Record<SendingTab, string> = { ...EVENT_SENDING_TYPE_LABELS, all: "الكل" };

type MediaKind = "image" | "video" | "pdf" | "file";
interface EventMedia {
  kind: MediaKind;
  url: string;
}

const MEDIA_LABELS: Record<MediaKind, string> = {
  image: "صورة",
  video: "فيديو",
  pdf: "PDF",
  file: "ملف",
};

const MEDIA_ICONS: Record<MediaKind, React.ElementType> = {
  image: ImageIcon,
  video: Video,
  pdf: FileText,
  file: FileIcon,
};

const IMAGE_EXT = /\.(jpe?g|png|gif|webp|svg|bmp|avif)$/i;
const VIDEO_EXT = /\.(mp4|webm|mov|m4v|ogv|ogg|avi|mkv|3gp)$/i;
const PDF_EXT = /\.pdf$/i;

/** Detects the media type from the file extension (ignoring any ?query/#hash), falling back to the field it came from. */
function detectMediaKind(path: string, fallback: MediaKind): MediaKind {
  const clean = path.split(/[?#]/)[0] ?? path;
  if (IMAGE_EXT.test(clean)) return "image";
  if (VIDEO_EXT.test(clean)) return "video";
  if (PDF_EXT.test(clean)) return "pdf";
  return fallback;
}

/** Every media item the event actually has (image / video / pdf / generic file), de-duplicated by URL. */
function getEventMedia(row: EventItem): EventMedia[] {
  const sources: Array<[string | null | undefined, MediaKind]> = [
    [row.image, "image"],
    [row.video, "video"],
    [row.pdf, "pdf"],
    [row.file, "file"],
  ];
  const seen = new Set<string>();
  const media: EventMedia[] = [];
  for (const [path, fieldKind] of sources) {
    if (!path || typeof path !== "string") continue;
    const url = resolveMediaUrl(path, ENV.API_BASE_URL);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    media.push({ kind: detectMediaKind(path, fieldKind), url });
  }
  return media;
}

function renderSendTypeBadge(type?: string | null) {
  switch (type) {
    case "pdf":
      return <Badge variant="danger">PDF</Badge>;
    case "video":
      return <Badge variant="primary">فيديو</Badge>;
    case "image":
      return <Badge variant="success">صورة</Badge>;
    default:
      return <span className="text-slate-400">-</span>;
  }
}

export const EventListView: React.FC<EventListViewProps> = ({
  scope,
  title,
  basePath,
}) => {
  const queryClient = useQueryClient();
  const { role } = useAuth();
  const { t } = useLocale();
  // Legacy AllEvent.jsx persisted the tab in localStorage["eventKuwaitActiveTab"] (default "upcoming").
  const [storedTab, setActiveTab] = usePersistentState<EventStatusTab>(
    "eventKuwaitActiveTab",
    "upcoming",
    (v): v is EventStatusTab => (EVENT_TABS as readonly string[]).includes(v)
  );
  // "أحداث الدعم" is for employees only; anyone else who had it saved falls back to "upcoming".
  const showSupportTab = role === "employee";
  const activeTab: EventStatusTab =
    storedTab === "support" && !showSupportTab ? "upcoming" : storedTab;
  const [sendingTab, setSendingTab] = usePersistentState<SendingTab>(
    "eventSendingTab",
    "new_send",
    (v): v is SendingTab => (SENDING_TABS as readonly string[]).includes(v)
  );
  /** The listed group; null = every event through the old addresses */
  const listType: EventSendingType | null = sendingTab === "all" ? null : sendingTab;
  /** A row's actions go to its own group's addresses; events without a group (not_available / empty) keep the old ones */
  const rowType = (row: EventItem): EventSendingType | null => eventSendingType(row.sending_type) ?? listType;
  const [countryId, setCountryId] = useState<string>("");
  const [assistantId, setAssistantId] = useState<string>("");
  const [eventDate, setEventDate] = useState<string>("");
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const [previewMedia, setPreviewMedia] = useState<EventMedia | null>(null);
  const [employeeModal, setEmployeeModal] = useState<EventItem["employee"] | null | undefined>(
    undefined
  );
  const [scanModal, setScanModal] = useState<EventItem["scan_employee"] | null | undefined>(
    undefined
  );
  const [showScanPass, setShowScanPass] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const { page, setPage, search, setSearch } = usePagination(1);
  const debouncedSearch = useDebounce(search, 350);

  const countriesQuery = useQuery({
    queryKey: ["events", "country-filter"],
    queryFn: () => eventsService.getCountryFilterList(),
    enabled: scope === "all",
  });

  // A role the backend doesn't give this list to gets an error here, and the two filters stay hidden
  const employeesQuery = useQuery({
    queryKey: EVENTS_KEYS.employeesFilter,
    queryFn: () => eventsService.getEmployeesFilterList(),
  });
  const employees = employeesQuery.data?.employees ?? [];

  const eventsQuery = useQuery({
    queryKey: EVENTS_KEYS.list({
      scope,
      tab: activeTab,
      sendingType: listType,
      page,
      search: debouncedSearch,
      countryId,
      assistantId,
      date: eventDate,
    }),
    queryFn: () =>
      eventsService.getEvents({
        scope,
        tab: activeTab,
        sendingType: listType,
        page,
        search: debouncedSearch,
        countryId,
        assistantId,
        date: eventDate,
      }),
  });

  /** A new filter shows other events: back to page 1, and drop the selection so bulk delete can't hit rows that are no longer shown */
  const changeFilter = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    set(e.target.value);
    setPage(1);
    setSelectedIds([]);
  };
  /** Coloured while its filter is on, so an active filter is visible at a glance */
  const filterSelectClass = (active: boolean) =>
    cn(
      "px-3 py-2 rounded-xl text-sm bg-white dark:bg-slate-800 border",
      active
        ? "border-primary text-primary font-semibold"
        : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
    );

  const deleteMutation = useMutation({
    mutationFn: (row: EventItem) => eventsService.deleteEvent(row.id, activeTab === "deleted", rowType(row)),
    onSuccess: (_d, { id: deletedId }) => {
      toast.success(t.common.deletedSuccess);
      setDeleteTarget(null);
      setSelectedIds((prev) => prev.filter((item) => String(item) !== String(deletedId)));
      void queryClient.invalidateQueries({ queryKey: EVENTS_KEYS.all });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: Array<string | number>) =>
      eventsService.deleteSelectedEvents(ids, activeTab === "deleted", listType),
    onSuccess: () => {
      toast.success("تم حذف العناصر المحددة بنجاح");
      setBulkDeleteOpen(false);
      setSelectedIds([]);
      void queryClient.invalidateQueries({ queryKey: EVENTS_KEYS.all });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const statusTransitionMutation = useMutation({
    mutationFn: async ({
      id,
      action,
      type,
    }: {
      id: number;
      action: "to_current" | "close" | "restore";
      type: EventSendingType | null;
    }) => {
      if (action === "to_current") return eventsService.moveToCurrentEvent(id, type);
      if (action === "close") return eventsService.closeEvent(id, type);
      return eventsService.restoreEvent(id, type);
    },
    onSuccess: () => {
      toast.success("تم تحديث حالة المناسبة بنجاح");
      void queryClient.invalidateQueries({ queryKey: EVENTS_KEYS.all });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const copyText = async (val: string | undefined, key: string) => {
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      setCopiedField(key);
      setTimeout(() => setCopiedField(null), 2000);
      toast.success("تم النسخ بنجاح");
    } catch {
      toast.error("فشل النسخ");
    }
  };

  const canModify = role !== "scan_employee";
  // Support tab reuses AllUpcoming.jsx (endpoint=/admin/events/support_events): same bulk delete + "to current".
  const isUpcomingLike = activeTab === "upcoming" || activeTab === "support";
  const allowSelection = canModify && (isUpcomingLike || activeTab === "deleted");
  const rows = eventsQuery.data?.data ?? [];

  const tabs: Array<{ id: EventStatusTab; label: string }> = [
    { id: "upcoming", label: t.events.upcoming },
    { id: "current", label: t.events.current },
    { id: "expired", label: t.events.expired },
    ...(showSupportTab ? [{ id: "support" as const, label: "أحداث الدعم" }] : []),
    { id: "deleted", label: t.events.deleted },
  ];

  const getInfoHref = (id: number) => `/dashboard/all-event/info/${id}`;

  const columns: ColumnDef<EventItem>[] = [
    {
      header: "عنوان المناسبة",
      render: (row) =>
        activeTab === "deleted" ? (
          <span className="font-bold">{row.title}</span>
        ) : (
          <Link
            href={getInfoHref(row.id)}
            className="font-bold text-primary hover:underline"
          >
            {row.title}
          </Link>
        ),
    },
    // "الكل" mixes both groups (and events with none), so it says which one each row is
    ...(sendingTab === "all"
      ? [
          {
            header: "القسم",
            render: (row: EventItem) => {
              const type = eventSendingType(row.sending_type);
              return type ? (
                <Badge variant={type === "new_send" ? "primary" : "success"}>{EVENT_SENDING_TYPE_LABELS[type]}</Badge>
              ) : (
                <span className="text-xs text-slate-400">غير محدد</span>
              );
            },
          },
        ]
      : []),
    { header: "العميل", render: (row) => getUserDisplayName(row.user) },
    { header: "الموقع", render: (row) => row.address || "-" },
    {
      header: "التاريخ",
      render: (row) => (row.time ? `${row.date} ${row.time}` : row.date || "-"),
    },
    {
      header: "نوع الإرسال",
      render: (row) => renderSendTypeBadge(row.send_type),
    },
    {
      header: "الوسائط",
      render: (row) => {
        const media = getEventMedia(row);
        if (media.length === 0) {
          return <span className="text-xs text-slate-400">لا توجد وسائط</span>;
        }
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            {media.map((m) => {
              const Icon = MEDIA_ICONS[m.kind];
              const className =
                "inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary/10 text-primary hover:bg-primary hover:text-white text-xs font-bold transition-colors cursor-pointer";
              // Generic files can't be previewed in the page, so open them in a new tab instead.
              return m.kind === "file" ? (
                <a
                  key={m.url}
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={className}
                  title="فتح الملف"
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{MEDIA_LABELS[m.kind]}</span>
                </a>
              ) : (
                <button
                  key={m.url}
                  type="button"
                  onClick={() => setPreviewMedia(m)}
                  className={className}
                  title={`عرض ${MEDIA_LABELS[m.kind]}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{MEDIA_LABELS[m.kind]}</span>
                </button>
              );
            })}
          </div>
        );
      },
    },
    {
      header: t.common.actions,
      render: (row) => (
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Legacy AllDeleted.jsx had no "enter event" button */}
          {activeTab !== "deleted" && (
            <Link
              href={getInfoHref(row.id)}
              className="p-2 rounded-lg bg-slate-800 text-white hover:bg-slate-950 transition-colors"
              title={t.events.eventDetails}
            >
              <Eye className="w-4 h-4" />
            </Link>
          )}

          {canModify && activeTab !== "deleted" && (
            <Link
              href={`${basePath}/edit/${row.id}`}
              className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-600 hover:bg-amber-500 hover:text-white transition-colors"
              title={t.common.edit}
            >
              <Edit2 className="w-4 h-4" />
            </Link>
          )}

          {canModify && role === "admin" && (
            <button
              type="button"
              onClick={() => setEmployeeModal(row.employee ?? null)}
              className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-600 hover:bg-blue-600 hover:text-white transition-colors cursor-pointer"
              title="بيانات الموظف"
            >
              <UserCheck className="w-4 h-4" />
            </button>
          )}

          {canModify && (
            <button
              type="button"
              onClick={() => {
                if (row.scan_employee) {
                  setShowScanPass(false);
                  setScanModal(row.scan_employee);
                } else {
                  toast.error("لا يوجد موظف دخول لهذه المناسبة");
                }
              }}
              className={cn(
                "p-2 rounded-lg transition-colors cursor-pointer",
                row.scan_employee
                  ? "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 hover:bg-emerald-600 hover:text-white"
                  : "bg-slate-100 dark:bg-slate-700 text-slate-400 hover:bg-slate-200"
              )}
              title={
                row.scan_employee
                  ? "بيانات موظف دخول المناسبة (Scan)"
                  : "لا يوجد موظف دخول لهذه المناسبة"
              }
            >
              <QrCode className="w-4 h-4" />
            </button>
          )}

          {canModify && isUpcomingLike && (
            <button
              type="button"
              disabled={statusTransitionMutation.isPending}
              onClick={() =>
                statusTransitionMutation.mutate({ id: row.id, action: "to_current", type: rowType(row) })
              }
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-primary hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              title="تحويل إلى المناسبات الحالية"
            >
              <ArrowRightLeft className="w-4 h-4" />
            </button>
          )}

          {canModify && activeTab === "current" && (
            <button
              type="button"
              disabled={statusTransitionMutation.isPending}
              onClick={() =>
                statusTransitionMutation.mutate({ id: row.id, action: "close", type: rowType(row) })
              }
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-amber-600 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              title="إغلاق المناسبة (منتهية)"
            >
              <Lock className="w-4 h-4" />
            </button>
          )}

          {canModify && (activeTab === "expired" || activeTab === "deleted") && (
            <button
              type="button"
              disabled={statusTransitionMutation.isPending}
              onClick={() =>
                statusTransitionMutation.mutate({ id: row.id, action: "restore", type: rowType(row) })
              }
              className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              title="إعادة فتح / استرجاع"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}

          {canModify && (
            <button
              type="button"
              onClick={() => setDeleteTarget(row)}
              className="p-2 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-500 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
              title={t.common.delete}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  const handleExport = () => {
    exportToExcel({
      data: rows,
      fileName: `events-${scope}-${sendingTab}-${activeTab}`,
      columns: [
        { header: "ID", accessor: (r) => r.id },
        { header: "العنوان", accessor: (r) => r.title },
        { header: "التاريخ", accessor: (r) => r.date },
        { header: "الموقع", accessor: (r) => r.address || "-" },
        { header: "العميل", accessor: (r) => getUserDisplayName(r.user) },
        { header: "المتاح", accessor: (r) => r.available ?? 0 },
      ],
    });
  };

  return (
    <div className="w-full space-y-5">
      <CrudHeader
        title={title}
        icon={<Calendar className="w-6 h-6" />}
        totalCount={eventsQuery.data?.meta?.total ?? rows.length}
        search={search}
        onSearchChange={setSearch}
        onRefresh={() => void eventsQuery.refetch()}
        addLink={canModify ? (listType ? `${basePath}/add?sending_type=${listType}` : `${basePath}/add`) : undefined}
        addText={t.events.addEvent}
        selectedCount={allowSelection ? selectedIds.length : 0}
        onBulkDelete={allowSelection ? () => setBulkDeleteOpen(true) : undefined}
        onExportExcel={rows.length > 0 ? handleExport : undefined}
        extraActions={
          <>
            {scope === "all" && activeTab !== "deleted" && (countriesQuery.data?.length ?? 0) > 0 && (
              <select value={countryId} onChange={changeFilter(setCountryId)} aria-label="تصفية حسب الدولة" className={filterSelectClass(Boolean(countryId))}>
                <option value="">كل الدول</option>
                {countriesQuery.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
            {/* UserCheck = company employee, as in the row actions, since a picked name alone doesn't say which list it's from */}
            {employees.length > 0 && (
              <span className="relative inline-flex items-center" title="موظف الشركة">
                <UserCheck aria-hidden className="pointer-events-none absolute start-3 h-4 w-4 text-slate-400" />
                <select value={assistantId} onChange={changeFilter(setAssistantId)} aria-label="تصفية حسب موظف الشركة" className={cn(filterSelectClass(Boolean(assistantId)), "ps-9")}>
                  <option value="">كل موظفي الشركة</option>
                  {employees.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </span>
            )}
            <span className="inline-flex items-center gap-1" title="تاريخ المناسبة">
              <input
                type="date"
                value={eventDate}
                onChange={(e) => {
                  setEventDate(e.target.value);
                  setPage(1);
                  setSelectedIds([]);
                }}
                aria-label="تصفية حسب تاريخ المناسبة"
                className={filterSelectClass(Boolean(eventDate))}
              />
              {eventDate && (
                <button
                  type="button"
                  onClick={() => {
                    setEventDate("");
                    setPage(1);
                    setSelectedIds([]);
                  }}
                  aria-label="إلغاء فلتر التاريخ"
                  title="إلغاء فلتر التاريخ"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </span>
          </>
        }
      />

      <div role="group" aria-label="قسم المناسبات" className="inline-flex flex-wrap gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80">
        {SENDING_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            aria-pressed={sendingTab === tab}
            onClick={() => {
              setSendingTab(tab);
              setSelectedIds([]);
              setPage(1);
            }}
            className={cn(
              "px-5 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer",
              sendingTab === tab
                ? "bg-white dark:bg-slate-900 text-primary shadow-sm"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100"
            )}
          >
            {SENDING_TAB_LABELS[tab]}
          </button>
        ))}
      </div>
      {sendingTab === "all" && (
        <p className="-mt-2 text-xs text-slate-500 dark:text-slate-400">
          كل المناسبات من القسمين، ومعها المناسبات اللي نوع إرسالها غير محدد.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              setSelectedIds([]);
              setPage(1);
            }}
            className={cn(
              "px-4 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer",
              activeTab === tab.id
                ? "bg-primary text-white shadow-sm"
                : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-primary/40"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {eventsQuery.isError ? (
        <ErrorFallback
          error={eventsQuery.error}
          onRetry={() => void eventsQuery.refetch()}
        />
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          meta={eventsQuery.data?.meta}
          onPageChange={setPage}
          isLoading={eventsQuery.isLoading}
          keyExtractor={(r) => r.id}
          selectable={allowSelection}
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          onBulkDelete={allowSelection ? () => setBulkDeleteOpen(true) : undefined}
        />
      )}

      <DeleteModal
        isOpen={Boolean(deleteTarget)}
        itemName={deleteTarget?.title}
        isDeleting={deleteMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget);
        }}
      />

      <DeleteModal
        isOpen={bulkDeleteOpen}
        message={`هل تريد حذف ${selectedIds.length} مناسبات محددة؟`}
        isDeleting={bulkDeleteMutation.isPending}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={() => bulkDeleteMutation.mutate(selectedIds)}
      />

      <Modal
        isOpen={Boolean(previewMedia)}
        onClose={() => setPreviewMedia(null)}
        title={previewMedia ? `معاينة ${MEDIA_LABELS[previewMedia.kind]} الدعوة` : ""}
        maxWidthClass="max-w-3xl"
      >
        {previewMedia && (
          <div className="space-y-3">
            {previewMedia.kind === "image" && (
              <img
                src={previewMedia.url}
                alt="Event preview"
                className="w-full max-h-[75vh] object-contain rounded-xl"
              />
            )}
            {previewMedia.kind === "video" && (
              <video
                key={previewMedia.url}
                src={previewMedia.url}
                controls
                playsInline
                className="w-full max-h-[75vh] rounded-xl bg-black"
              />
            )}
            {previewMedia.kind === "pdf" && (
              <iframe
                src={previewMedia.url}
                title="PDF preview"
                className="w-full h-[70vh] rounded-xl border border-slate-200 dark:border-slate-700 bg-white"
              />
            )}
            <div className="flex justify-end">
              <a
                href={previewMedia.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-primary transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                فتح في نافذة جديدة
              </a>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={employeeModal !== undefined}
        onClose={() => setEmployeeModal(undefined)}
        title="بيانات الموظف"
        maxWidthClass="max-w-md"
      >
        {employeeModal ? (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50">
              <span className="text-slate-500">الاسم الكامل</span>
              <span className="font-bold">{employeeModal.name || "-"}</span>
            </div>
            <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50">
              <span className="text-slate-500">الوظيفة</span>
              <span className="font-semibold text-primary">
                {employeeModal.role || "مصمم جرافيك"}
              </span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-400 text-center py-6">لا توجد بيانات موظف</p>
        )}
      </Modal>

      <Modal
        isOpen={scanModal !== undefined}
        onClose={() => setScanModal(undefined)}
        title="بيانات موظف دخول المناسبة (Scan)"
        maxWidthClass="max-w-md"
      >
        {scanModal && (
          <div className="space-y-3 text-sm">
            {scanModal.name && (
              <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50">
                <span className="text-slate-500">الاسم</span>
                <span className="font-bold">{scanModal.name}</span>
              </div>
            )}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 text-xs">البريد الإلكتروني</span>
                <button
                  type="button"
                  onClick={() => void copyText(scanModal.email, "email")}
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary cursor-pointer"
                >
                  {copiedField === "email" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>نسخ</span>
                </button>
              </div>
              <p className="font-mono text-left" dir="ltr">
                {scanModal.email || "غير متوفر"}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 text-xs">كلمة المرور</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowScanPass((p) => !p)}
                    className="text-slate-500 hover:text-primary cursor-pointer"
                  >
                    {showScanPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyText(scanModal.pass, "pass")}
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary cursor-pointer"
                  >
                    {copiedField === "pass" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>نسخ</span>
                  </button>
                </div>
              </div>
              <p className="font-mono text-left" dir="ltr">
                {showScanPass ? scanModal.pass || "-" : scanModal.pass ? "••••••••" : "-"}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                void copyText(
                  `البريد: ${scanModal.email || ""}\nكلمة المرور: ${scanModal.pass || ""}`,
                  "all"
                )
              }
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              <span>نسخ بيانات الدخول كاملة</span>
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
};
