"use client";

import { Phone } from "lucide-react";
import { adminService } from "@/services/admin.service";
import type { PhoneSettingItem } from "@/types";
import { GenericCrudView } from "@/components/dashboard/GenericCrudView";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useLocale } from "@/context/LocaleContext";

export default function PhoneSettingsPage() {
    const { t } = useLocale();
  
  return (
    <GenericCrudView<PhoneSettingItem>
      resourceKey="phone-settings"
      title="إعدادات الهواتف"
      icon={<Phone className="w-6 h-6" />}
      allowedRoles={["admin", "employee"]}
      addHref="/dashboard/phone-setting/add"
      editHref={(r) => `/dashboard/phone-setting/edit/${r.id}`}
      service={{
        list: adminService.phoneSettings.list,
        destroy: adminService.phoneSettings.destroy,
        multiDelete: adminService.phoneSettings.multiDelete,
      }}
      getItemLabel={(r) => `${r.country_name || ""} - ${r.phone_number || r.id}`}
      columns={[
        { header: "#", render: (_r, _i, idx) => idx },
        { header: "الدولة", accessorKey: "country_name" },
        { header: "رقم الهاتف", accessorKey: "phone_number" },
        { header: "Sender ID", accessorKey: "sender_id" },
        {header:"الحالة",     render: (r) => (
                    <StatusBadge
                      status={r.status === 1 }
                      trueLabel={t.common.active}
                      falseLabel={t.common.inactive}
                    />
                  ), },
                 
        {
          header: "Phone Number ID",
          render: (r) => r.phone_number_id || r.phone_numer_id || "-",
        },
      ]}
    />
  );
}
