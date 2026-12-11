"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { CalendarCheck, Check, Copy, MapPin, UserCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/context/LocaleContext";
import { adminService } from "@/services/admin.service";
import type { AssistantItem } from "@/types";
import { GenericCrudView } from "@/components/dashboard/GenericCrudView";

export default function AssistantsPage() {
  const { role } = useAuth();
  const { t } = useLocale();
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const handleCopyCredentials = async (row: AssistantItem) => {
    const email = row.email || "";
    const pass = row.pass || "";
    const textToCopy = pass
      ? `${t.assistants.emailField}: ${email}\n${t.assistants.passwordField}: ${pass}`
      : `${t.assistants.emailField}: ${email}`;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedId(row.id);
      setTimeout(() => setCopiedId(null), 2000);
      toast.success(pass ? t.assistants.copySuccessBoth : t.assistants.copySuccessEmail);
    } catch {
      toast.error(t.assistants.copyFail);
    }
  };

  return (
    <GenericCrudView<AssistantItem>
      resourceKey="assistants"
      title={t.assistants.title}
      icon={<UserCheck className="w-6 h-6" />}
      allowedRoles={["admin", "employee"]}
      addHref="/dashboard/assistant/add"
      editHref={(r) => `/dashboard/assistant/edit/${r.id}`}
      service={{
        list: adminService.assistants.list,
        destroy: adminService.assistants.destroy,
        multiDelete: adminService.assistants.multiDelete,
      }}
      getItemLabel={(r) => r.name}
      columns={[
        { header: "#", render: (_r, _i, idx) => idx },
        { header: t.assistants.colName, accessorKey: "name" },
        { header: t.assistants.colEmail, accessorKey: "email" },
        {
          header: t.assistants.colMobile,
          render: (r) => `${r.mobile_code ?? ""}${r.mobile || ""}` || "-",
        },
        {
          header: t.assistants.colRole,
          render: (r) => {
            const type = r.user_type || r.role;
            if (type === "scan_employee") return t.assistants.roleEventEmployee;
            if (type === "employee") return t.assistants.roleCompanyEmployee;
            return type || "-";
          },
        },
      ]}
      extraRowActions={(row) => (
        <div className="flex items-center gap-1.5 action-btn-group">
          <button
            type="button"
            onClick={() => void handleCopyCredentials(row)}
            className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
            title={t.assistants.copyLogin}
          >
            {copiedId === row.id ? (
              <Check className="w-4 h-4" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
          {role === "admin" && (
            <Link
              href={`/dashboard/assistant/view/${row.id}`}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-primary hover:text-white transition-colors"
              title={t.assistants.viewLocations}
            >
              <MapPin className="w-4 h-4" />
            </Link>
          )}
          <Link
            href={`/dashboard/assistant/attendance/${row.id}`}
            className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-600 hover:bg-blue-600 hover:text-white transition-colors"
            title={t.assistants.viewAttendance}
          >
            <CalendarCheck className="w-4 h-4" />
          </Link>
        </div>
      )}
    />
  );
}
