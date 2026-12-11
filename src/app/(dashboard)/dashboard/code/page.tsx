"use client";

import { Smartphone } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { adminService } from "@/services/admin.service";
import type { MobileCodeItem } from "@/types";
import { GenericCrudView } from "@/components/dashboard/GenericCrudView";

export default function MobileCodesPage() {
  const { t } = useLocale();
  return (
    <GenericCrudView<MobileCodeItem>
      resourceKey="mobile-codes"
      title={t.mobileCodes.title}
      icon={<Smartphone className="w-6 h-6" />}
      allowedRoles={["admin", "employee"]}
      addHref="/dashboard/code/add"
      editHref={(r) => `/dashboard/code/edit/${r.id}`}
      service={{
        list: adminService.mobileCodes.list,
        destroy: adminService.mobileCodes.destroy,
        multiDelete: adminService.mobileCodes.multiDelete,
      }}
      getItemLabel={(r) => `${r.ar_country_name || r.country_name || ""} (${r.code})`}
      columns={[
        { header: "#", render: (_r, _i, idx) => idx },
        { header: t.mobileCodes.colCode, accessorKey: "code" },
        { header: t.mobileCodes.colCountryShort, accessorKey: "country_code" },
        {
          header: t.mobileCodes.colCountryAr,
          render: (r) => r.ar_country_name || r.country_name || "-",
        },
        { header: t.mobileCodes.colCountryEn, accessorKey: "en_country_name" },
        {
          header: "العملة",
          render: (r) => r.currency?.ar_name ?? (r.currency_id ? `#${r.currency_id}` : "-"),
        },
      ]}
    />
  );
}
