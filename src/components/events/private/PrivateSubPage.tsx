"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import type { UserRole } from "@/types";
import { EVENTS_KEYS, eventsService } from "@/services/events.service";
import { BackHeader } from "@/components/ui/BackHeader";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

/**
 * Shell for private-invitation sub-pages (legacy `privateinvitations/information/:id/<child>` routes):
 * role guard + back header showing the invitation title.
 */
export const PrivateSubPage: React.FC<{
  eventId: string;
  title: string;
  backHref?: string;
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}> = ({
  eventId,
  title,
  backHref,
  allowedRoles = ["admin", "employee", "scan_employee"],
  children,
}) => {
  const detailQuery = useQuery({
    queryKey: EVENTS_KEYS.privateDetail(eventId),
    queryFn: () => eventsService.getPrivateEventById(eventId),
  });

  return (
    <RoleGuard allowedRoles={allowedRoles}>
      <div className="w-full space-y-5">
        <BackHeader
          title={title}
          subtitle={detailQuery.data?.title}
          backHref={backHref ?? `/dashboard/privateinvitations/${eventId}`}
        />
        {children}
      </div>
    </RoleGuard>
  );
};
