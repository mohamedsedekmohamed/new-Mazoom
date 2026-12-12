"use client";

import { Globe } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { adminService } from "@/services/admin.service";
import type { CountryItem } from "@/types";
import { GenericCrudView } from "@/components/dashboard/GenericCrudView";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default function CountriesPage() {
  const { t } = useLocale();
  return (
    <GenericCrudView<CountryItem>
      resourceKey="countries"
      title={t.countries.title}
      icon={<Globe className="w-6 h-6" />}
      allowedRoles={["admin", "employee"]}
      addHref="/dashboard/countries-event/add"
      editHref={(r) => `/dashboard/countries-event/edit/${r.id}`}
      service={{
        list: adminService.countries.list,
        destroy: adminService.countries.destroy,
        multiDelete: adminService.countries.multiDelete,
      }}
      getItemLabel={(r) => r.name || r.ar_name || r.code || `#${r.id}`}
      columns={[
        { header: "#", render: (_r, _i, idx) => idx },
        {
          header: t.countries.colName,
          render: (r) => r.name || r.ar_name || r.en_name || "-",
        },
        {
          header: "المنطقة الزمنية",
          render: (r) =>
            r.time_zone ? (
              <span dir="ltr" className="font-mono text-xs">{r.time_zone}</span>
            ) : (
              <span className="text-xs text-amber-600">غير محددة</span>
            ),
        },
        {
          header: t.countries.colStatus,
          render: (r) => (
            <StatusBadge
              status={r.status === true || r.status === 1 || r.status === "1" || r.status === "active"}
              trueLabel={t.common.active}
              falseLabel={t.common.inactive}
            />
          ),
        },
      ]}
    />
  );
}
