"use client";

import { History } from "lucide-react";
import { adminService } from "@/services/admin.service";
import type { NegotiationItem } from "@/types";
import { GenericCrudView } from "@/components/dashboard/GenericCrudView";

export default function NegotiationHistoryPage() {
  return (
    <GenericCrudView<NegotiationItem>
      resourceKey="negotiation-history"
      title="سجل المفاوضات"
      icon={<History className="w-6 h-6" />}
      allowedRoles={["admin", "employee"]}
      service={{
        list: adminService.negotiationHistory.list,
        destroy: adminService.negotiationHistory.destroy,
      }}
      getItemLabel={(r) => r.user_name || `#${r.id}`}
      columns={[
        { header: "#", render: (_r, _i, idx) => idx },
        { header: "الاسم", accessorKey: "user_name" },
        { header: "الجوال", render: (r) => r.user_mobile || r.mobile || "-" },
        { header: "الباقة", accessorKey: "package" },
        { header: "السعر", render: (r) => r.package_price ?? r.amount ?? "-" },
      ]}
    />
  );
}
