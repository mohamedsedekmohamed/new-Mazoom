"use client";

import { Package } from "lucide-react";
import { adminService } from "@/services/admin.service";
import type { PackageItem } from "@/types";
import { GenericCrudView } from "@/components/dashboard/GenericCrudView";

export default function PackagesPage() {
  return (
    <GenericCrudView<PackageItem>
      resourceKey="packages"
      title="الباقات"
      icon={<Package className="w-6 h-6" />}
      allowedRoles={["admin", "employee"]}
      addHref="/dashboard/packages/add"
      editHref={(r) => `/dashboard/packages/edit/${r.id}`}
      previewImageAccessor={(r) => r.image}
      service={{
        list: adminService.packages.list,
        destroy: adminService.packages.destroy,
        multiDelete: adminService.packages.multiDelete,
      }}
      getItemLabel={(r) => r.ar_name}
      getDetails={(r) => [
        { label: "الاسم بالعربية", value: r.ar_name },
        { label: "الاسم بالإنجليزية", value: r.en_name || "-" },
        { label: "عدد المدعوين", value: r.users_count },
        { label: "السعر", value: r.price },
        {
          label: "العملة",
          value:
            typeof r.currency === "string"
              ? r.currency
              : r.currency?.ar_name || r.currency?.en_name || "-",
        },
        { label: "الوصف", value: r.description || "-", fullWidth: true },
      ]}
      columns={[
        { header: "#", render: (_r, _i, idx) => idx },
        { header: "الاسم (عربي)", accessorKey: "ar_name" },
        { header: "الاسم (إنجليزي)", accessorKey: "en_name" },
        { header: "عدد المدعوين", accessorKey: "users_count" },
        { header: "السعر", accessorKey: "price" },
        {
          header: "العملة",
          render: (r) =>
            typeof r.currency === "string"
              ? r.currency
              : r.currency?.ar_name || r.currency?.en_name || "-",
        },
      ]}
    />
  );
}
