"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Check, Eye, Plus, X } from "lucide-react";
import Link from "next/link";
import { useLocale } from "@/context/LocaleContext";
import { usePagination } from "@/hooks/usePagination";
import { adminService } from "@/services/admin.service";
import type { PaymentMethodItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { ENV } from "@/constants/env";
import { resolveMediaUrl } from "@/utils/helpers";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/utils/helpers";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { DetailsModal } from "@/components/ui/DetailsModal";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

export default function PaymentsApprovalPage() {
  const queryClient = useQueryClient();
  const { t } = useLocale();
  const [tab, setTab] = useState<"pending" | "history">("pending");
  const [detailsTarget, setDetailsTarget] = useState<PaymentMethodItem | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const { page, setPage } = usePagination(1);

  const query = useQuery({
    queryKey: ["payments", tab, page],
    queryFn: () =>
      tab === "pending"
        ? adminService.payments.listPending(page, "")
        : adminService.payments.listHistory(page, ""),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: "approve" | "reject" }) =>
      adminService.payments.updateStatus(id, status),
    onSuccess: (_d, vars) => {
      toast.success(vars.status === "approve" ? "تم قبول الدفع بنجاح" : "تم رفض الدفع");
      void queryClient.invalidateQueries({ queryKey: ["payments"] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const rows = query.data?.data ?? [];

  const columns: ColumnDef<PaymentMethodItem>[] = [
    { header: "#", render: (_r, _i, idx) => idx },
    { header: "العميل", render: (r) => r.user_name || r.ar_name || "-" },
    { header: "الجوال", accessorKey: "user_mobile" },
    { header: "الباقة", render: (r) => r.package || r.package_name || "-" },
    {
      header: "المبلغ",
      render: (r) =>
        `${r.price ?? r.amount ?? "-"}${r.currency ? ` ${r.currency}` : ""}`,
    },
    {
      header: "الإيصال",
      render: (r) =>
        r.receipt ? (
          <button
            type="button"
            onClick={() => setReceiptPreview(resolveMediaUrl(r.receipt!, ENV.API_BASE_URL))}
            className="text-xs font-bold text-primary underline cursor-pointer"
          >
            عرض الإيصال
          </button>
        ) : (
          "-"
        ),
    },
    {
      header: "الحالة",
      render: (r) => <Badge variant="info">{String(r.status ?? r.is_paid ?? "-")}</Badge>,
    },
    {
      header: t.common.actions,
      render: (row) => (
    <div className="flex items-center gap-1.5">
<button
  type="button"
  onClick={() => setDetailsTarget(row)}
  className="shrink-0 p-2 rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-600 hover:text-white transition-colors duration-200 cursor-pointer"
  title={t.common.view}
>
  <Eye className="w-4 h-4 pointer-events-none" />
</button>

  {tab === "pending" && (
    <>
      <button
        type="button"
        disabled={statusMutation.isPending}
        onClick={() => statusMutation.mutate({ id: row.id, status: "approve" })}
        className="shrink-0 p-2 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
        title="قبول الدفع"
      >
        <Check className="w-4 h-4 pointer-events-none" />
      </button>

      <button
        type="button"
        disabled={statusMutation.isPending}
        onClick={() => statusMutation.mutate({ id: row.id, status: "reject" })}
        className="shrink-0 p-2 rounded-lg bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
        title="رفض الدفع"
      >
        <X className="w-4 h-4 pointer-events-none" />
      </button>
    </>
  )}
</div>
      ),
    },
  ];

  return (
    <RoleGuard allowedRoles={["admin", "employee"]}>
      <div className="space-y-5">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">طرق الدفع</h1>
          <Link
            href="/dashboard/payment-method/add"
            className="btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة وسيلة دفع</span>
          </Link>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setTab("pending");
              setPage(1);
            }}
            className={cn(
              "px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer",
              tab === "pending"
                ? "bg-primary text-white"
                : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
            )}
          >
            المدفوعات المعلقة
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("history");
              setPage(1);
            }}
            className={cn(
              "px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer",
              tab === "history"
                ? "bg-primary text-white"
                : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
            )}
          >
            سجل المدفوعات
          </button>
        </div>

        {query.isError ? (
          <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <DataTable
            data={rows}
            columns={columns}
            meta={query.data?.meta}
            onPageChange={setPage}
            isLoading={query.isLoading}
            keyExtractor={(r) => r.id}
          />
        )}

        {detailsTarget && (
          <DetailsModal
            isOpen={Boolean(detailsTarget)}
            onClose={() => setDetailsTarget(null)}
            title={`تفاصيل الدفع #${detailsTarget.id}`}
            details={[
              { label: "الاسم", value: detailsTarget.user_name || detailsTarget.ar_name || "-" },
              { label: "الجوال", value: detailsTarget.user_mobile || "-" },
              { label: "الباقة", value: detailsTarget.package || detailsTarget.package_name || "-" },
              { label: "المبلغ", value: String(detailsTarget.price ?? detailsTarget.amount ?? "-") },
              { label: "الحالة", value: String(detailsTarget.status ?? detailsTarget.is_paid ?? "-") },
            ]}
          />
        )}

        <Modal
          isOpen={Boolean(receiptPreview)}
          onClose={() => setReceiptPreview(null)}
          title="صورة إيصال الدفع"
          maxWidthClass="max-w-2xl"
        >
          {receiptPreview && (
            <img
              src={receiptPreview}
              alt="Payment receipt"
              className="w-full max-h-[75vh] object-contain rounded-xl"
            />
          )}
        </Modal>
      </div>
    </RoleGuard>
  );
}
