"use client";

import toast from "react-hot-toast";
import { Check, Eye, MessageSquare } from "lucide-react";
import { adminService } from "@/services/admin.service";
import type { ContactMessageItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { GenericCrudView } from "@/components/dashboard/GenericCrudView";

export default function ContactMessagesPage() {
  return (
    <GenericCrudView<ContactMessageItem>
      resourceKey="messages"
      title="رسائل التواصل"
      icon={<MessageSquare className="w-6 h-6" />}
      allowedRoles={["admin", "employee"]}
      service={{
        list: adminService.messages.list,
        destroy: adminService.messages.destroy,
        multiDelete: adminService.messages.multiDelete,
      }}
      getItemLabel={(r) =>
        r.name || `${r.first_name ?? ""} ${r.last_name ?? ""}`.trim() || r.email || `#${r.id}`
      }
      columns={[
        { header: "#", render: (_r, _i, idx) => idx },
        {
          header: "الاسم",
          render: (r) =>
            r.name || `${r.first_name ?? ""} ${r.last_name ?? ""}`.trim() || "-",
        },
        { header: "الجوال", accessorKey: "mobile" },
        { header: "البريد الإلكتروني", accessorKey: "email" },
        {
          header: "الرسالة",
          render: (r) => (
            <span className="line-clamp-1 max-w-xs block">{r.message}</span>
          ),
        },
      ]}
      extraRowActions={(row, refetch) => {
        const isSeen = row.seen === 1 || row.seen === true;
        return (
          <button
            type="button"
            disabled={isSeen}
            onClick={async () => {
              try {
                await adminService.messages.markSeen(row.id);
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
      getDetails={(r) => [
        {
          label: "الاسم",
          value: r.name || `${r.first_name ?? ""} ${r.last_name ?? ""}`.trim() || "-",
        },
        { label: "الجوال", value: r.mobile || "-" },
        { label: "البريد الإلكتروني", value: r.email || "-" },
        { label: "نص الرسالة", value: r.message, fullWidth: true },
      ]}
    />
  );
}
