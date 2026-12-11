"use client";

import { Coins } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { adminService } from "@/services/admin.service";
import type { CurrencyItem } from "@/types";
import { GenericCrudView } from "@/components/dashboard/GenericCrudView";

export default function CurrencyPage() {
  const { t } = useLocale();
  return (
    <GenericCrudView<CurrencyItem>
      resourceKey="currencies"
      title={t.currencies.title}
      icon={<Coins className="w-6 h-6" />}
      allowedRoles={["admin"]}
      addHref="/dashboard/currency/add"
      editHref={(r) => `/dashboard/currency/edit/${r.id}`}
      service={{
        list: adminService.currencies.list,
        destroy: adminService.currencies.destroy,
        multiDelete: adminService.currencies.multiDelete,
      }}
      getItemLabel={(r) => r.ar_name}
      columns={[
        { header: "#", render: (_r, _i, idx) => idx },
        { header: t.currencies.colNameAr, accessorKey: "ar_name" },
        { header: t.currencies.colNameEn, accessorKey: "en_name" },
      ]}
    />
  );
}
