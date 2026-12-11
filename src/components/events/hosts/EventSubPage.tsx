"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import type { UserRole } from "@/types";
import { EVENTS_KEYS, eventsService } from "@/services/events.service";
import { BackHeader } from "@/components/ui/BackHeader";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

/** Shell for all-event/info/:id sub-pages: role guard + back header with the event title */
export const EventSubPage: React.FC<{
  eventId: string;
  title: string;
  backHref: string;
  allowedRoles?: UserRole[];
  actions?: React.ReactNode;
  children: React.ReactNode;
}> = ({ eventId, title, backHref, allowedRoles = ["admin", "employee", "scan_employee"], actions, children }) => {
  const detailQuery = useQuery({
    queryKey: EVENTS_KEYS.detail(eventId),
    queryFn: () => eventsService.getEventById(eventId),
  });
  return (
    <RoleGuard allowedRoles={allowedRoles}>
      <div className="w-full space-y-5">
        <BackHeader title={title} subtitle={detailQuery.data?.title} backHref={backHref} actions={actions} />
        {children}
      </div>
    </RoleGuard>
  );
};

export const eventHostsHref = (eventId: string) => `/dashboard/all-event/info/${eventId}/event_host`;
