"use client";

import { Palette } from "lucide-react";
import { ENV } from "@/constants/env";
import { adminService } from "@/services/admin.service";
import type { DesignItem } from "@/types";
import { resolveMediaUrl } from "@/utils/helpers";
import { GenericCrudView } from "@/components/dashboard/GenericCrudView";

export default function WebDesignsPage() {
  return (
    <GenericCrudView<DesignItem>
      resourceKey="web-designs"
      title="تصاميم الويب"
      icon={<Palette className="w-6 h-6" />}
      allowedRoles={["admin"]}
      addHref="/dashboard/desginsweb/add"
      editHref={(r) => `/dashboard/desginsweb/edit/${r.id}`}
      previewImageAccessor={(r) => r.file}
      service={{
        list: adminService.webDesigns.list,
        destroy: adminService.webDesigns.destroy,
        multiDelete: adminService.webDesigns.multiDelete,
      }}
      getItemLabel={(r) => r.ar_name}
      columns={[
        { header: "#", render: (_r, _i, idx) => idx },
        {
          header: "التصميم",
          render: (r) => (
            <img
              src={resolveMediaUrl(r.file, ENV.API_BASE_URL)}
              alt={r.ar_name}
              className="w-12 h-16 object-cover rounded-lg border"
            />
          ),
        },
        { header: "الاسم (عربي)", accessorKey: "ar_name" },
        { header: "الاسم (إنجليزي)", accessorKey: "en_name" },
      ]}
    />
  );
}
