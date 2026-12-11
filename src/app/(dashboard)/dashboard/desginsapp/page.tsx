"use client";

import { Palette } from "lucide-react";
import { ENV } from "@/constants/env";
import { useLocale } from "@/context/LocaleContext";
import { adminService } from "@/services/admin.service";
import type { DesignItem } from "@/types";
import { resolveMediaUrl } from "@/utils/helpers";
import { GenericCrudView } from "@/components/dashboard/GenericCrudView";

export default function AppDesignsPage() {
  const { t } = useLocale();
  return (
    <GenericCrudView<DesignItem>
      resourceKey="app-designs"
      title={t.designs.appTitle}
      icon={<Palette className="w-6 h-6" />}
      allowedRoles={["admin"]}
      addHref="/dashboard/desginsapp/add"
      editHref={(r) => `/dashboard/desginsapp/edit/${r.id}`}
      previewImageAccessor={(r) => r.file}
      service={{
        list: adminService.appDesigns.list,
        destroy: adminService.appDesigns.destroy,
        multiDelete: adminService.appDesigns.multiDelete,
      }}
      getItemLabel={(r) => r.ar_name}
      columns={[
        { header: "#", render: (_r, _i, idx) => idx },
        {
          header: t.designs.colDesign,
          render: (r) => (
            <img
              src={resolveMediaUrl(r.file, ENV.API_BASE_URL)}
              alt={r.ar_name}
              className="w-12 h-16 object-cover rounded-lg border"
            />
          ),
        },
        { header: t.designs.colNameAr, accessorKey: "ar_name" },
        { header: t.designs.colNameEn, accessorKey: "en_name" },
      ]}
    />
  );
}
