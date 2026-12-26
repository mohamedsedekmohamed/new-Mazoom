"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Camera,
  ListChecks,
  Link2,
  MapPin,
  MessageCircle,
  MessageSquare,
  Package,
  QrCode,
  Send,
  UserCheck,
  UserCog,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/context/LocaleContext";
import { EVENTS_KEYS, eventsService } from "@/services/events.service";
import { cn } from "@/utils/helpers";
import { BackHeader } from "@/components/ui/BackHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { eventHostsHref } from "@/components/events/hosts/EventSubPage";
import { EnterEventTab } from "@/components/events/workspace/EnterEventTab";
import { EventEntryUsersTab } from "@/components/events/workspace/EventEntryUsersTab";
import { GuestChatsTab } from "@/components/events/workspace/GuestChatsTab";
import { WhatsappLinkChatTab } from "@/components/events/workspace/WhatsappLinkChatTab";
import { EventLocationTab } from "@/components/events/workspace/EventLocationTab";
import { EventMemoriesTab } from "@/components/events/workspace/EventMemoriesTab";
import { EventPackageTab } from "@/components/events/workspace/EventPackageTab";
import { GuestsVisitorsTab } from "@/components/events/workspace/GuestsVisitorsTab";
import { QrScannerTab } from "@/components/events/workspace/QrScannerTab";
import { ReportsTab } from "@/components/events/workspace/ReportsTab";
import { SendBroadcastTab } from "@/components/events/workspace/SendBroadcastTab";
import { WhatsappMetaTab } from "@/components/events/workspace/WhatsappMetaTab";

type WorkspaceTab =
  | "guests"
  | "send"
  | "reports"
  | "enterevent"
  | "entry"
  | "whatsapplink"
  | "chats"
  | "scanner"
  | "location"
  | "package"
  | "whatsapp"
  | "memories";

/**
 * Shared by all-event/info/:id and events/Info/:id (legacy EventKuwait/Info/Info.jsx served both).
 * Legacy index tab was "دخول المناسبة" (KwEventUsers).
 */
export const EventWorkspaceView: React.FC<{ eventId: string; backHref?: string }> = ({
  eventId,
  backHref = "/dashboard/all-event",
}) => {
  const { role } = useAuth();
  const { t } = useLocale();
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("entry");

  const eventQuery = useQuery({
    queryKey: EVENTS_KEYS.detail(eventId),
    queryFn: () => eventsService.getEventById(eventId),
  });

  const tabs = useMemo(() => {
    const allTabs: Array<{
      id: WorkspaceTab;
      label: string;
      icon: React.ReactNode;
      restrictedForScan?: boolean;
    }> = [
      { id: "guests", label: t.events.guestsList, icon: <Users className="w-4 h-4" /> },
      { id: "send", label: t.events.sendInvitations, icon: <Send className="w-4 h-4" /> },
      { id: "reports", label: t.events.reports, icon: <BarChart3 className="w-4 h-4" /> },
      { id: "enterevent", label: "مسموح لهم بالدخول", icon: <UserCheck className="w-4 h-4" /> },
      { id: "entry", label: "دخول المناسبة", icon: <ListChecks className="w-4 h-4" /> },
      { id: "scanner", label: t.events.scanner, icon: <QrCode className="w-4 h-4" /> },
      { id: "location", label: t.events.location, icon: <MapPin className="w-4 h-4" /> },
      { id: "package", label: "الباقة", icon: <Package className="w-4 h-4" />, restrictedForScan: true },
      { id: "whatsapp", label: "واتساب ميتا", icon: <MessageCircle className="w-4 h-4" />, restrictedForScan: true },
      { id: "memories", label: t.events.memories, icon: <Camera className="w-4 h-4" />, restrictedForScan: true },
      { id: "whatsapplink", label: "واتساب لينك", icon: <Link2 className="w-4 h-4" />, restrictedForScan: true },
      { id: "chats", label: "محادثات المدعوين", icon: <MessageSquare className="w-4 h-4" />, restrictedForScan: true },
    ];

    if (role === "scan_employee") {
      return allTabs.filter((tab) => !tab.restrictedForScan);
    }
    return allTabs;
  }, [role, t.events]);

  if (eventQuery.isLoading) {
    return <LoadingSpinner text={t.common.loading} />;
  }

  if (eventQuery.isError || !eventQuery.data) {
    return (
      <ErrorFallback
        error={eventQuery.error}
        onRetry={() => void eventQuery.refetch()}
      />
    );
  }

  const event = eventQuery.data;

  return (
    <div className="w-full space-y-6">
      <BackHeader
        title={event.title}
        subtitle={`${event.date || ""} ${event.address ? `• ${event.address}` : ""}`}
        backHref={backHref}
        actions={<Badge variant="primary">المتاح: {event.available ?? 0}</Badge>}
      />

      <div className="flex flex-wrap gap-2 bg-white dark:bg-slate-800 p-2 rounded-2xl border border-slate-100 dark:border-slate-700">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer",
              activeTab === tab.id
                ? "bg-primary text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
        {/* Event hosts has its own sub-pages (guests, edit, voices), so this tab opens that page */}
        <Link
          href={eventHostsHref(eventId)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
        >
          <UserCog className="w-4 h-4" />
          <span>كول سنتر</span>
        </Link>
      </div>

      {activeTab === "guests" && <GuestsVisitorsTab eventId={eventId} />}
      {activeTab === "send" && <SendBroadcastTab eventId={eventId} />}
      {activeTab === "reports" && <ReportsTab eventId={eventId} />}
      {activeTab === "enterevent" && <EnterEventTab eventId={eventId} />}
      {activeTab === "scanner" && <QrScannerTab eventId={eventId} eventTitle={event.title} />}
      {activeTab === "location" && (
        <EventLocationTab event={event} onUpdated={() => void eventQuery.refetch()} />
      )}
      {activeTab === "package" && <EventPackageTab eventId={eventId} />}
      {activeTab === "whatsapp" && <WhatsappMetaTab eventId={eventId} />}
      {activeTab === "memories" && <EventMemoriesTab eventId={eventId} />}
      {activeTab === "entry" && <EventEntryUsersTab eventId={eventId} />}
      {activeTab === "whatsapplink" && <WhatsappLinkChatTab eventId={eventId} />}
      {activeTab === "chats" && <GuestChatsTab eventId={eventId} />}
    </div>
  );
};
