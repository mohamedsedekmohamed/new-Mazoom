"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { KeyRound, Layers, Users } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { adminService } from "@/services/admin.service";
import type { ClientUserItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { GenericCrudView } from "@/components/dashboard/GenericCrudView";
import { Modal } from "@/components/ui/Modal";

export default function UsersPage() {
  const { t } = useLocale();
  const [passwordModal, setPasswordModal] = useState<{
    name?: string;
    pass?: string;
  } | null>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);

  const handleFetchPass = async (id: number) => {
    try {
      setLoadingId(id);
      const res = await adminService.users.getEventHostPass(id);
      if (res) {
        setPasswordModal(res);
      } else {
        toast.error(t.users.noLoginData);
      }
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <>
      <GenericCrudView<ClientUserItem>
        resourceKey="users"
        title={t.users.title}
        icon={<Users className="w-6 h-6" />}
        allowedRoles={["admin", "employee"]}
        addHref="/dashboard/users/add"
        editHref={(r) => `/dashboard/users/edit/${r.id}`}
        service={{
          list: adminService.users.list,
          destroy: adminService.users.destroy,
          multiDelete: adminService.users.multiDelete,
        }}
        getItemLabel={(r) => r.name}
        columns={[
          { header: "#", render: (_r, _i, idx) => idx },
          { header: t.users.colName, accessorKey: "name" },
          {
            header: t.users.colMobile,
            render: (r) => `${r.mobile_code ?? ""}${r.mobile || ""}` || "-",
          },
          {
            header: t.users.colPackage,
            render: (r) => r.offer?.ar_name || t.users.colNone,
          },
          { header: t.users.colBalance, render: (r) => r.balance ?? 0 },
          {
            header: t.users.colCreatedAt,
            render: (r) => (r.created_at ? r.created_at.slice(0, 10) : "-"),
          },
        ]}
        extraRowActions={(row) => (
          <div className="flex items-center gap-1.5 action-btn-group">
            <Link
              href={`/dashboard/users/usersubscribers/${row.id}`}
              className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-colors"
              title={t.users.viewSubscriptions}
            >
              <Layers className="w-4 h-4" />
            </Link>
            <button
              type="button"
              disabled={loadingId === row.id}
              onClick={() => void handleFetchPass(row.id)}
              className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-600 hover:bg-blue-600 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              title={t.users.viewPassword}
            >
              <KeyRound className="w-4 h-4" />
            </button>
          </div>
        )}
      />

      <Modal
        isOpen={Boolean(passwordModal)}
        onClose={() => setPasswordModal(null)}
        title={t.users.loginDataTitle}
        maxWidthClass="max-w-md"
      >
        {passwordModal && (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50">
              <span className="text-slate-500">{t.common.name}:</span>
              <span className="font-bold">{passwordModal.name || "-"}</span>
            </div>
            <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50">
              <span className="text-slate-500">{t.common.passwordPrefix}:</span>
              <span className="font-mono font-bold tracking-wider">
                {passwordModal.pass || "-"}
              </span>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
