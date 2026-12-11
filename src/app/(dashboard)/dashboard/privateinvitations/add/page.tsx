"use client";

import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { PrivateInvitationFormView } from "@/components/events/PrivateInvitationFormView";

export default function AddPrivateInvitationPage() {
  return (
    <RoleGuard allowedRoles={["admin", "employee"]}>
      <PrivateInvitationFormView />
    </RoleGuard>
  );
}
