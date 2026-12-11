"use client";

import { ShieldCheck } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { adminService } from "@/services/admin.service";
import type { ManagerItem } from "@/types";
import { GenericCrudView } from "@/components/dashboard/GenericCrudView";

export default function ManagersPage() {
  const { t } = useLocale();
  return (
    <GenericCrudView<ManagerItem>
      resourceKey="managers"
      title={t.managers.title}
      icon={<ShieldCheck className="w-6 h-6" />}
      allowedRoles={["admin"]}
      addHref="/dashboard/manager/add"
      editHref={(r) => `/dashboard/manager/edit/${r.id}`}
      service={{
        list: adminService.managers.list,
        destroy: adminService.managers.destroy,
        multiDelete: adminService.managers.multiDelete,
      }}
      getItemLabel={(r) => r.name}
      columns={[
        { header: "#", render: (_r, _i, idx) => idx },
        { header: t.managers.colName, accessorKey: "name" },
        { header: t.managers.colEmail, accessorKey: "email" },
        { header: t.managers.colMobile, accessorKey: "mobile" },
      ]}
    />
  );
}
