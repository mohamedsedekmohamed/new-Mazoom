"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  ChevronLeft,
  ChevronRight,
  Info,
  MessageSquareText,
  Mic,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useDebounce } from "@/hooks/useDebounce";
import { EVENT_HOSTS_KEYS, eventHostsService, type EventHost } from "@/services/eventHosts.service";
import { parseApiError } from "@/utils/apiError";
import { cn } from "@/utils/helpers";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { eventHostsHref } from "@/components/events/hosts/EventSubPage";
import { Avatar, HeaderIcon, HostChatPanel } from "@/components/chat/HostChatPanel";
import { useHostCalls } from "@/components/chat/useHostCalls";
import type { ChatUserInfo } from "@/types";

const fmtNum = (v?: number | string) => Number(v ?? 0).toLocaleString("en-US");
const fmtDate = (v?: string) => v?.split("T")[0]?.split(" ")[0] ?? "-";
const phoneOf = (h: EventHost) => `${h.mobile_code ? `+${String(h.mobile_code).replace(/^\+/, "")}` : ""} ${h.mobile || ""}`.trim();

/**
 * "أصحاب الحدث" (port of CradRouteItems/EventHost.jsx), WhatsApp-style:
 * hosts list on one side, chat + calls + host actions on the other.
 */
export const EventHostsListView: React.FC<{ eventId: string }> = ({ eventId }) => {
  const { role } = useAuth();
  const queryClient = useQueryClient();
  const base = eventHostsHref(eventId);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 400);
  const [selected, setSelected] = useState<EventHost | null>(null);
  const [showInfo, setShowInfo] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<EventHost | null>(null);
  const { startCall, inCall, callUi } = useHostCalls();
  const fileRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const query = useQuery({
    queryKey: EVENT_HOSTS_KEYS.list(eventId, page, debounced),
    queryFn: () => eventHostsService.list(eventId, page, debounced),
  });
  const hosts = query.data?.data ?? [];
  const meta = query.data?.meta;
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["event-hosts"] });

  // keep the open chat's data fresh (balance etc.) after a refetch
  const active = selected ? hosts.find((h) => h.id === selected.id) ?? selected : null;

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  const del = useMutation({
    mutationFn: (id: number) => eventHostsService.remove(id),
    onSuccess: (_d, id) => {
      toast.success("تم حذف صاحب المناسبة بنجاح");
      setDeleteTarget(null);
      if (selected?.id === id) setSelected(null);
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
  });

  const menuItems = active
    ? [
        { label: "المدعوين والتقرير", icon: <Users className="h-4 w-4" />, href: `${base}/${active.id}` },
        ...(role !== "scan_employee" ? [{ label: "إضافة مدعوين", icon: <UserPlus className="h-4 w-4" />, href: `${base}/${active.id}/add-member` }] : []),
        { label: "صوت التهنئة", icon: <Mic className="h-4 w-4" />, href: `${base}/${active.id}/voices` },
        { label: "بيانات الشخص", icon: <Info className="h-4 w-4" />, href: `${base}/${active.id}/info` },
        { label: "تعديل", icon: <Pencil className="h-4 w-4" />, href: `${base}/${active.id}/edit` },
        { label: importMutation.isPending ? "جاري الاستيراد..." : "استيراد Excel", icon: <Upload className="h-4 w-4" />, action: "import" as const },
        { label: "حذف", icon: <Trash2 className="h-4 w-4" />, danger: true, action: "delete" as const },
      ]
    : [];

  return (
    <div className="space-y-4">
      <div className="flex h-[calc(100vh-11rem)] min-h-[560px] overflow-hidden rounded-2xl border border-slate-200 dark:border-[#222d34] bg-white dark:bg-[#111b21] shadow-sm">
        {/* Hosts list */}
        <aside className={cn("flex w-full flex-col border-e border-slate-200 dark:border-[#222d34] lg:w-[380px] lg:shrink-0", active && "hidden lg:flex")}>
          <div className="flex items-center justify-between gap-2 bg-[#f0f2f5] dark:bg-[#202c33] px-4 py-3">
            <div>
              <p className="font-bold text-slate-900 dark:text-[#e9edef]">المحادثات</p>
              <p className="text-xs text-slate-500 dark:text-[#8696a0]">{meta?.total ?? hosts.length} مضيف</p>
            </div>
            <Link
              href={`${base}/add`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#00a884] px-3.5 py-2 text-sm font-bold text-white hover:bg-[#008f72]"
            >
              <Plus className="h-4 w-4" /> إضافة مضيف
            </Link>
          </div>

          <div className="border-b border-slate-100 dark:border-[#222d34] px-3 py-2">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="بحث بالاسم أو الجوال..."
                className="w-full rounded-lg bg-[#f0f2f5] dark:bg-[#202c33] py-2 ps-10 pe-3 text-sm text-slate-800 dark:text-[#e9edef] placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {query.isError ? (
              <div className="p-4">
                <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />
              </div>
            ) : query.isLoading ? (
              <div className="space-y-1 p-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-3">
                    <span className="h-12 w-12 animate-pulse rounded-full bg-slate-200 dark:bg-[#202c33]" />
                    <span className="flex-1 space-y-2">
                      <span className="block h-3 w-1/2 animate-pulse rounded bg-slate-200 dark:bg-[#202c33]" />
                      <span className="block h-3 w-1/3 animate-pulse rounded bg-slate-100 dark:bg-[#182229]" />
                    </span>
                  </div>
                ))}
              </div>
            ) : hosts.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">لا يوجد أصحاب حدث</p>
            ) : (
              hosts.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setSelected(h)}
                  className={cn(
                    "flex w-full items-center gap-3 px-3 text-start transition-colors cursor-pointer",
                    active?.id === h.id ? "bg-[#f0f2f5] dark:bg-[#2a3942]" : "hover:bg-[#f5f6f6] dark:hover:bg-[#202c33]"
                  )}
                >
                  <Avatar name={h.name} size="lg" />
                  <span className="min-w-0 flex-1 border-b border-slate-100 dark:border-[#222d34] py-3">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate font-bold text-slate-900 dark:text-[#e9edef]">{h.name}</span>
                      <span className="shrink-0 text-xs text-slate-400 dark:text-[#8696a0]">{fmtDate(h.created_at)}</span>
                    </span>
                    <span className="mt-0.5 flex items-center justify-between gap-2 text-sm text-slate-500 dark:text-[#8696a0]">
                      <span dir="ltr" className="truncate">{phoneOf(h)}</span>
                      <span className="shrink-0 text-xs">الرصيد: {fmtNum(h.available)}</span>
                    </span>
                  </span>
                </button>
              ))
            )}
          </div>

          {meta && meta.last_page > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 dark:border-[#222d34] px-3 py-2 text-xs text-slate-500 dark:text-[#8696a0]">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-full p-1.5 hover:bg-black/5 disabled:opacity-30 cursor-pointer dark:hover:bg-white/10" title="السابق">
                <ChevronRight className="h-4 w-4" />
              </button>
              <span>
                عرض {meta.from ?? (page - 1) * meta.per_page + 1} - {meta.to ?? Math.min(page * meta.per_page, meta.total)} من {meta.total}
              </span>
              <button type="button" disabled={page >= meta.last_page} onClick={() => setPage((p) => p + 1)} className="rounded-full p-1.5 hover:bg-black/5 disabled:opacity-30 cursor-pointer dark:hover:bg-white/10" title="التالي">
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          )}
        </aside>

        {/* Chat */}
        <section className={cn("min-w-0 flex-1", !active && "hidden lg:block")}>
          {active ? (
            <HostChatPanel
              key={active.id}
              peer={{ id: active.id, name: active.name, mobile: phoneOf(active) }}
              onBack={() => setSelected(null)}
              onStartCall={(peer, type) => void startCall(peer, type)}
              callDisabled={inCall}
              headerActions={
                <>
                  <HeaderIcon title="بيانات صاحب الحدث" active={showInfo} onClick={() => setShowInfo((v) => !v)}>
                    <Info className="h-5 w-5" />
                  </HeaderIcon>
                  <div ref={menuRef} className="relative">
                    <HeaderIcon title="المزيد من الخيارات" active={menuOpen} onClick={() => setMenuOpen((v) => !v)}>
                      <MoreVertical className="h-5 w-5" />
                    </HeaderIcon>
                    {menuOpen && (
                      <div className="absolute end-0 top-full z-30 mt-1 w-56 rounded-xl bg-white dark:bg-[#233138] py-2 shadow-xl">
                        {menuItems.map((it) => {
                          const cls = cn(
                            "flex w-full items-center gap-3 px-4 py-2.5 text-start text-sm cursor-pointer hover:bg-slate-100 dark:hover:bg-[#182229]",
                            it.danger ? "text-red-500" : "text-slate-700 dark:text-[#d1d7db]"
                          );
                          return it.href ? (
                            <Link key={it.label} href={it.href} className={cls} onClick={() => setMenuOpen(false)}>
                              {it.icon}
                              {it.label}
                            </Link>
                          ) : (
                            <button
                              key={it.label}
                              type="button"
                              className={cls}
                              onClick={() => {
                                setMenuOpen(false);
                                if (it.action === "import") fileRef.current?.click();
                                else if (it.action === "delete") setDeleteTarget(active);
                              }}
                            >
                              {it.icon}
                              {it.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              }
              topSlot={showInfo ? (user) => <HostInfoCard host={active} payment={user} /> : null}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-4 border-b-[6px] border-[#25d366] bg-[#f0f2f5] dark:bg-[#222e35] px-6 text-center">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-white dark:bg-[#111b21] text-[#00a884] shadow-sm">
                <MessageSquareText className="h-10 w-10" />
              </span>
              <div>
                <p className="text-2xl font-light text-slate-700 dark:text-[#e9edef]">كول سنتر أصحاب الحدث</p>
                <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-[#8696a0]">
                  اختر صاحب حدث من القائمة لبدء المحادثة، أو الاتصال به صوتياً أو بالفيديو، وإدارة المدعوين والرصيد.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && active) importMutation.mutate({ hostId: active.id, file });
          e.target.value = "";
        }}
      />

      {callUi}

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

const PAYMENT_TYPE_LABELS: Record<string, string> = { cash: "كاش", key_net: "كي نت" };
const PAID_STATUS: Record<string, { label: string; className: string }> = {
  paid: { label: "تم الدفع", className: "text-emerald-600 dark:text-emerald-400" },
  not_paid: { label: "غير مدفوع", className: "text-red-600 dark:text-red-400" },
};

/**
 * Host details shown under the chat header (toggle with the info icon).
 * Payment status and type come with the chat's messages (data.user of user_chat/messages/{id}).
 */
const HostInfoCard: React.FC<{ host: EventHost; payment: ChatUserInfo | null }> = ({ host, payment }) => {
  const paid = payment?.is_paid ? PAID_STATUS[payment.is_paid] : undefined;
  // legacy table: "المتاح" = balance, "الرصيد" = available
  const items: Array<{ label: string; value: React.ReactNode; ltr?: boolean; className?: string }> = [
    { label: "حالة الدفع", value: paid?.label ?? (payment?.is_paid || "-"), className: paid?.className },
    { label: "نوع الدفع", value: payment?.payment_type ? PAYMENT_TYPE_LABELS[payment.payment_type] ?? payment.payment_type : "-" },
    { label: "إجمالي الرصيد", value: fmtNum(host.available) },
    { label: "الرصيد المتاح", value: fmtNum(host.balance) },
    { label: "البريد الإلكتروني", value: host.email || "-", ltr: true },
    { label: "تاريخ الإنشاء", value: fmtDate(host.created_at) },
  ];
  return (
    <div className="grid grid-cols-2 gap-2 border-b border-slate-200/70 dark:border-white/5 bg-white dark:bg-[#111b21] p-3 md:grid-cols-3 2xl:grid-cols-6">
      {items.map((it) => (
        <div key={it.label} className="rounded-xl bg-[#f0f2f5] dark:bg-[#202c33] px-3 py-2">
          <p className="text-[11px] text-slate-500 dark:text-[#8696a0]">{it.label}</p>
          <p className={cn("truncate font-bold", it.className ?? "text-slate-900 dark:text-[#e9edef]")} dir={it.ltr ? "ltr" : undefined}>
            {it.value}
          </p>
        </div>
      ))}
    </div>
  );
};
