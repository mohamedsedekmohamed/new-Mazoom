"use client";

import { use, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Camera,
  ListChecks,
  MessageSquare,
  Mic,
  Package,
  QrCode,
  Send,
  UserCheck,
  Users,
} from "lucide-react";
import { EVENTS_KEYS, eventsService } from "@/services/events.service";
import { cn } from "@/utils/helpers";
import { BackHeader } from "@/components/ui/BackHeader";
import { Badge } from "@/components/ui/Badge";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { EnterEventTab } from "@/components/events/workspace/EnterEventTab";
import { EventMemoriesTab } from "@/components/events/workspace/EventMemoriesTab";
import { EventPackageTab } from "@/components/events/workspace/EventPackageTab";
import { GuestsVisitorsTab } from "@/components/events/workspace/GuestsVisitorsTab";
import { QrScannerTab } from "@/components/events/workspace/QrScannerTab";
import { ReportsTab } from "@/components/events/workspace/ReportsTab";
import { CustomSendTab } from "@/components/events/private/CustomSendTab";
import { GuestChatsTab } from "@/components/events/workspace/GuestChatsTab";
import { CustomUserListTab } from "@/components/events/private/CustomUserListTab";
import { CustomVoiceMessagesView } from "@/components/events/private/CustomVoiceMessagesView";

/** Mirrors legacy Privateinvitations/Information.jsx tabs (index route = report) */
type TabId =
  | "guests"
  | "send"
  | "userlist"
  | "enterevent"
  | "reports"
  | "package"
  | "memories"
  | "customvoice"
  | "scanner"
  | "chats";

export default function PrivateInvitationWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [activeTab, setActiveTab] = useState<TabId>("reports");

  const detailQuery = useQuery({
    queryKey: EVENTS_KEYS.privateDetail(id),
    queryFn: () => eventsService.getPrivateEventById(id),
  });

  if (detailQuery.isLoading) return <LoadingSpinner />;
  if (detailQuery.isError || !detailQuery.data) {
    return <ErrorFallback error={detailQuery.error} onRetry={() => void detailQuery.refetch()} />;
  }

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: "guests", label: "المدعوين", icon: <Users className="w-4 h-4" /> },
    { id: "send", label: "الدعوات", icon: <Send className="w-4 h-4" /> },
    { id: "userlist", label: "دخول المناسبة", icon: <ListChecks className="w-4 h-4" /> },
    { id: "enterevent", label: "المسموح لهم بالدخول", icon: <UserCheck className="w-4 h-4" /> },
    { id: "reports", label: "تقارير", icon: <BarChart3 className="w-4 h-4" /> },
    { id: "package", label: "الباقة", icon: <Package className="w-4 h-4" /> },
    { id: "memories", label: "الذكريات", icon: <Camera className="w-4 h-4" /> },
    { id: "customvoice", label: "الرسائل الصوتية", icon: <Mic className="w-4 h-4" /> },
    { id: "scanner", label: "Scanner", icon: <QrCode className="w-4 h-4" /> },
    { id: "chats", label: "الدردشة", icon: <MessageSquare className="w-4 h-4" /> },
  ];


  return (
    <div className="w-full space-y-6">
      <BackHeader
        title={detailQuery.data.title}
        subtitle={detailQuery.data.date}
        backHref="/dashboard/privateinvitations"
        actions={<Badge variant="primary">المتاح: {detailQuery.data.available ?? 0}</Badge>}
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
      </div>

      {activeTab === "guests" && <GuestsVisitorsTab eventId={id} isCustom />}
      {activeTab === "send" && <CustomSendTab eventId={id} />}
      {activeTab === "userlist" && <CustomUserListTab eventId={id} />}
      {activeTab === "reports" && <ReportsTab eventId={id} isCustom />}
      {activeTab === "enterevent" && <EnterEventTab eventId={id} isCustom />}
      {activeTab === "package" && <EventPackageTab eventId={id} isCustom />}
      {activeTab === "scanner" && <QrScannerTab eventId={id} isCustom eventTitle={detailQuery.data.title} />}
      {activeTab === "memories" && <EventMemoriesTab eventId={id} isCustom />}
      {activeTab === "customvoice" && <CustomVoiceMessagesView eventId={id} />}
      {activeTab === "chats" && <GuestChatsTab eventId={id} isCustom />}
    </div>
  );
}
