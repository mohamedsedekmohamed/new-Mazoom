"use client";

import { HelpCircle } from "lucide-react";
import { adminService } from "@/services/admin.service";
import type { UseItem } from "@/types";
import { GenericCrudView } from "@/components/dashboard/GenericCrudView";
import { safeExternalUrl } from "@/utils/helpers";

export default function AppUsesPage() {
  return (
    <GenericCrudView<UseItem>
      resourceKey="app-uses"
      title="طريقة الاستخدام"
      icon={<HelpCircle className="w-6 h-6" />}
      allowedRoles={["admin", "employee"]}
      addHref="/dashboard/uses/add"
      editHref={(r) => `/dashboard/uses/edit/${r.id}`}
      service={{
        list: adminService.uses.list,
        destroy: adminService.uses.destroy,
        multiDelete: adminService.uses.multiDelete,
      }}
      getItemLabel={(r) => r.ar_desc || r.en_desc || `#${r.id}`}
      columns={[
        { header: "#", render: (_r, _i, idx) => idx },
        {
          header: "الوصف (عربي)",
          render: (r) => r.ar_desc || r.ar_title || "-",
        },
        {
          header: "الوصف (إنجليزي)",
          render: (r) => r.en_desc || r.en_title || "-",
        },
        {
          header: "الرابط",
          render: (r) =>
            safeExternalUrl(r.link) ? (
              <a
                href={safeExternalUrl(r.link)}
                target="_blank"
                rel="noreferrer"
                className="text-primary underline text-xs"
              >
                فتح الرابط
              </a>
            ) : (
              "-"
            ),
        },
      ]}
    />
  );
}
