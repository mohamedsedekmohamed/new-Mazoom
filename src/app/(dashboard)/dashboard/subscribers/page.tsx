"use client";

import toast from "react-hot-toast";
import { Check, Eye, Mail } from "lucide-react";
import { adminService } from "@/services/admin.service";
import type { SubscriberItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { GenericCrudView } from "@/components/dashboard/GenericCrudView";

export default function SubscribersPage() {
  return (
    <GenericCrudView<SubscriberItem>
      resourceKey="subscribers"
      title="المشتركين في النشرة البريدية"
      icon={<Mail className="w-6 h-6" />}
      allowedRoles={["admin", "employee"]}
      service={{
        list: adminService.subscribers.list,
        destroy: adminService.subscribers.destroy,
        multiDelete: adminService.subscribers.multiDelete,
      }}
      getItemLabel={(r) => r.email}
      columns={[
        { header: "#", render: (_r, _i, idx) => idx },
        { header: "البريد الإلكتروني", accessorKey: "email" },
        { header: "تاريخ الاشتراك", accessorKey: "created_at" },
      ]}
      extraRowActions={(row, refetch) => {
        const isSeen = row.seen === 1 || row.seen === true;
        return (
          <button
            type="button"
            disabled={isSeen}
            onClick={async () => {
              try {
                await adminService.subscribers.markSeen(row.id);
                toast.success("تم التحديد كمقروء");
                refetch();
              } catch (err) {
                toast.error(parseApiError(err).message);
              }
            }}
            className={
              isSeen
                ? "p-2 rounded-lg bg-slate-100 text-slate-400 cursor-not-allowed"
                : "p-2 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
            }
            title={isSeen ? "مقروء" : "تحديد كمقروء"}
          >
            {isSeen ? <Check className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        );
      }}
      excelColumns={[
        { header: "ID", accessor: (r) => r.id },
        { header: "البريد الإلكتروني", accessor: (r) => r.email },
        { header: "التاريخ", accessor: (r) => r.created_at },
      ]}
    />
  );
}
