"use client";

import { use } from "react";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { PrivateInvitationFormView } from "@/components/events/PrivateInvitationFormView";

export default function EditPrivateInvitationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <RoleGuard allowedRoles={["admin", "employee"]}>
      <PrivateInvitationFormView id={id} />
    </RoleGuard>
  );
}
