"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { CreditCard, Edit2, Plus, Trash2 } from "lucide-react";
import { adminService } from "@/services/admin.service";
import type { UserOrderItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { BackHeader } from "@/components/ui/BackHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

export default function UserSubscribersPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const queryClient = useQueryClient();
  const [deleteTarget, setDeleteTarget] = useState<UserOrderItem | null>(null);

  const query = useQuery({
    queryKey: ["user-subscribers", id],
    queryFn: () => adminService.users.getUserOrders(id),
  });

  const deleteMutation = useMutation({
    mutationFn: (orderId: number) => adminService.users.deleteOrder(orderId),
    onSuccess: () => {
      toast.success("تم حذف الاشتراك بنجاح");
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["user-subscribers", id] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const rows = query.data?.orders ?? [];

  const columns: ColumnDef<UserOrderItem>[] = [
    { header: "#", render: (_r, _i, idx) => idx },
    { header: "نوع الاشتراك", accessorKey: "type" },
    {
      header: "مدة الاشتراك",
      render: (r) => {
        const unit =
          r.duration_type === "month" ? "شهر" : r.duration_type === "day" ? "يوم" : "سنة";
        return `${r.duration ?? 0} ${unit}`;
      },
    },
    { header: "تاريخ البدء", accessorKey: "start_subscription_date" },
    { header: "عدد المستخدمين", accessorKey: "users_count" },
    { header: "السعر", accessorKey: "total" },
    {
      header: "حالة الدفع",
      render: (r) => (
        <Badge variant={r.is_paid === "paid" ? "success" : "warning"}>
          {r.is_paid === "paid" ? "مدفوع" : "غير مدفوع"}
        </Badge>
      ),
    },
    { header: "تاريخ العملية", accessorKey: "operation_date" },
    {
      header: "الإجراءات",
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Link
            href={`/dashboard/users/usersubscribers/edit/${row.id}?userId=${id}`}
            className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-600 hover:bg-amber-500 hover:text-white transition-colors"
            title="تعديل"
          >
            <Edit2 className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            className="p-2 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-500 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
            title="حذف"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <RoleGuard allowedRoles={["admin", "employee"]}>
      <div className="w-full space-y-5">
        <BackHeader
          title={`اشتراكات العميل${query.data?.user?.name ? `: ${query.data.user.name}` : ""}`}
          backHref="/dashboard/users"
          actions={
            <Link href={`/dashboard/users/usersubscribers/${id}/add`}>
              <Button leftIcon={<Plus className="w-4 h-4" />}>إضافة اشتراك</Button>
            </Link>
          }
        />

        {query.isError ? (
          <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <DataTable
            data={rows}
            columns={columns}
            isLoading={query.isLoading}
            keyExtractor={(r) => r.id}
            emptyIcon={<CreditCard className="w-8 h-8" />}
          />
        )}

        <DeleteModal
          isOpen={Boolean(deleteTarget)}
          itemName={`اشتراك #${deleteTarget?.id ?? ""}`}
          isDeleting={deleteMutation.isPending}
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => {
            if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
          }}
        />
      </div>
    </RoleGuard>
  );
}
