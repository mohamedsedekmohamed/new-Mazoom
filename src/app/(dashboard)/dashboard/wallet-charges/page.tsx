"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Check, Pencil, Trash2, Wallet, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/context/LocaleContext";
import { usePagination } from "@/hooks/usePagination";
import { adminService } from "@/services/admin.service";
import type { WalletChargeItem, WalletChargeStatus } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { cn } from "@/utils/helpers";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Modal } from "@/components/ui/Modal";
import { SavingOverlay } from "@/components/ui/SavingOverlay";

const STATUS_UI: Record<WalletChargeStatus, { label: string; variant: "warning" | "success" | "danger" }> = {
  pending: { label: "معلق", variant: "warning" },
  approve: { label: "مقبول", variant: "success" },
  reject: { label: "مرفوض", variant: "danger" },
};

const fieldCls =
  "w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/30";

const formatAmount = (r: WalletChargeItem) => `${r.amount} ${r.currency_ar_name || r.currency_name || ""}`.trim();

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });
};

export default function WalletChargesPage() {
  const queryClient = useQueryClient();
  const { t } = useLocale();
  const { role } = useAuth();
  const isAdmin = role === "admin";

  const [tab, setTab] = useState<"pending" | "history">("pending");
  const { page, setPage } = usePagination(1);

  const [approveTarget, setApproveTarget] = useState<WalletChargeItem | null>(null);
  const [rejectTarget, setRejectTarget] = useState<WalletChargeItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [editTarget, setEditTarget] = useState<WalletChargeItem | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editCurrency, setEditCurrency] = useState("");
  const [editReason, setEditReason] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<WalletChargeItem | null>(null);

  const query = useQuery({
    queryKey: ["wallet-charges", tab, page],
    queryFn: () => (tab === "pending" ? adminService.walletCharges.listPending(page) : adminService.walletCharges.listHistory(page)),
  });

  const currenciesQuery = useQuery({
    queryKey: ["currencies", "all"],
    queryFn: () => adminService.currencies.list(1, ""),
    enabled: Boolean(editTarget),
  });
  const currencies = currenciesQuery.data?.data ?? [];

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["wallet-charges"] });

  const statusMutation = useMutation({
    mutationFn: (vars: { id: number; status: "approve" } | { id: number; status: "reject"; reject_reason: string }) => {
      const { id, ...payload } = vars;
      return adminService.walletCharges.changeStatus(id, payload);
    },
    onSuccess: (_d, vars) => {
      toast.success(vars.status === "approve" ? "تم قبول الطلب وإضافة المبلغ للمحفظة" : "تم رفض الطلب");
      setApproveTarget(null);
      setRejectTarget(null);
      setRejectReason("");
      refresh();
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const updateMutation = useMutation({
    mutationFn: () => {
      if (!editTarget) throw new Error("no target");
      return adminService.walletCharges.update(editTarget.id, {
        amount: Number(editAmount),
        ...(editCurrency ? { currency_id: Number(editCurrency) } : {}),
        ...(editTarget.status === "reject" ? { reject_reason: editReason.trim() || null } : {}),
      });
    },
    onSuccess: () => {
      toast.success("تم تعديل الطلب بنجاح");
      setEditTarget(null);
      refresh();
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.walletCharges.destroy(id),
    onSuccess: () => {
      toast.success("تم حذف الطلب");
      setDeleteTarget(null);
      refresh();
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const openEdit = (r: WalletChargeItem) => {
    setEditTarget(r);
    setEditAmount(String(r.amount));
    setEditCurrency(r.currency_id ? String(r.currency_id) : "");
    setEditReason(r.reject_reason ?? "");
  };

  const iconBtn =
    "shrink-0 p-2 rounded-lg transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:pointer-events-none";

  const columns: ColumnDef<WalletChargeItem>[] = [
    { header: "العميل", render: (r) => r.user_name || "-" },
    {
      header: "الجوال",
      render: (r) =>
        r.user_mobile ? (
          <span dir="ltr">
            {r.user_mobile_code ? `${r.user_mobile_code} ` : ""}
            {r.user_mobile}
          </span>
        ) : (
          "-"
        ),
    },
    { header: "وسيلة الدفع", render: (r) => r.payment_method_name || "-" },
    { header: "المبلغ", render: (r) => <span className="font-bold">{formatAmount(r)}</span> },
    {
      header: "الحالة",
      render: (r) => {
        const ui = STATUS_UI[r.status] ?? { label: r.status, variant: "warning" as const };
        return <Badge variant={ui.variant}>{ui.label}</Badge>;
      },
    },
    ...(tab === "history"
      ? [{ header: "سبب الرفض", render: (r: WalletChargeItem) => r.reject_reason || "-" } as ColumnDef<WalletChargeItem>]
      : []),
    { header: "التاريخ", render: (r) => <span className="text-xs whitespace-nowrap">{formatDate(r.created_at)}</span> },
    {
      header: t.common.actions,
      render: (row) => (
        <div className="flex items-center gap-1.5">
          {row.status === "pending" && (
            <>
              <button
                type="button"
                onClick={() => setApproveTarget(row)}
                className={`${iconBtn} bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white`}
                title="قبول"
              >
                <Check className="w-4 h-4 pointer-events-none" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setRejectTarget(row);
                  setRejectReason("");
                }}
                className={`${iconBtn} bg-red-50 text-red-500 hover:bg-red-500 hover:text-white`}
                title="رفض"
              >
                <X className="w-4 h-4 pointer-events-none" />
              </button>
            </>
          )}
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => openEdit(row)}
                className={`${iconBtn} bg-sky-50 text-sky-600 hover:bg-sky-600 hover:text-white`}
                title="تعديل"
              >
                <Pencil className="w-4 h-4 pointer-events-none" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(row)}
                className={`${iconBtn} bg-slate-100 text-slate-500 hover:bg-red-600 hover:text-white`}
                title="حذف"
              >
                <Trash2 className="w-4 h-4 pointer-events-none" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  const tabBtn = (key: "pending" | "history", label: string) => (
    <button
      type="button"
      onClick={() => {
        setTab(key);
        setPage(1);
      }}
      className={cn(
        "px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer",
        tab === key
          ? "bg-primary text-white"
          : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
      )}
    >
      {label}
    </button>
  );

  const amountChanged = editTarget && Number(editAmount) !== Number(editTarget.amount);

  return (
    <RoleGuard allowedRoles={["admin", "employee"]}>
      <div className="space-y-5">
        <div className="flex items-center gap-2.5 text-primary">
          <Wallet className="w-6 h-6" />
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">طلبات شحن المحفظة</h1>
        </div>

        <div className="flex gap-2">
          {tabBtn("pending", "الطلبات المعلقة")}
          {tabBtn("history", "السجل")}
        </div>

        {query.isError ? (
          <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <DataTable
            data={query.data?.data ?? []}
            columns={columns}
            meta={query.data?.meta}
            onPageChange={setPage}
            isLoading={query.isLoading}
            keyExtractor={(r) => r.id}
            emptyIcon={<Wallet className="w-8 h-8" />}
            emptyTitle={tab === "pending" ? "لا توجد طلبات معلقة" : "لا يوجد سجل بعد"}
          />
        )}

        {/* Approve confirm: adds the amount to the user's wallet */}
        <Modal
          isOpen={Boolean(approveTarget)}
          onClose={() => setApproveTarget(null)}
          title="قبول طلب الشحن"
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setApproveTarget(null)}>
                إلغاء
              </Button>
              <Button
                isLoading={statusMutation.isPending}
                onClick={() => approveTarget && statusMutation.mutate({ id: approveTarget.id, status: "approve" })}
              >
                تأكيد القبول
              </Button>
            </div>
          }
        >
          {approveTarget && (
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              سيتم إضافة <span className="font-bold text-slate-900 dark:text-white">{formatAmount(approveTarget)}</span> إلى محفظة{" "}
              <span className="font-bold text-slate-900 dark:text-white">{approveTarget.user_name || "المستخدم"}</span>. لا يمكن تغيير حالة
              الطلب بعد معالجته.
            </p>
          )}
        </Modal>

        {/* Reject: reason is required by the API */}
        <Modal
          isOpen={Boolean(rejectTarget)}
          onClose={() => setRejectTarget(null)}
          title="رفض طلب الشحن"
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setRejectTarget(null)}>
                إلغاء
              </Button>
              <Button
                variant="danger"
                isLoading={statusMutation.isPending}
                disabled={!rejectReason.trim()}
                onClick={() =>
                  rejectTarget && statusMutation.mutate({ id: rejectTarget.id, status: "reject", reject_reason: rejectReason.trim() })
                }
              >
                تأكيد الرفض
              </Button>
            </div>
          }
        >
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-200 mb-2">
            سبب الرفض <span className="text-red-500">*</span>
          </label>
          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            rows={3}
            placeholder="مثال: لم يتم استلام التحويل"
            className={fieldCls}
          />
        </Modal>

        {/* Edit (admin only) */}
        <Modal
          isOpen={Boolean(editTarget)}
          onClose={() => setEditTarget(null)}
          title={editTarget ? `تعديل الطلب #${editTarget.id}` : ""}
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setEditTarget(null)}>
                إلغاء
              </Button>
              <SavingOverlay isOpen={updateMutation.isPending} />
              <Button
                disabled={updateMutation.isPending || !(Number(editAmount) > 0)}
                onClick={() => updateMutation.mutate()}
              >
                حفظ
              </Button>
            </div>
          }
        >
          {editTarget && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-200 mb-2">المبلغ</label>
                <input type="number" min="0" step="any" value={editAmount} onChange={(e) => setEditAmount(e.target.value)} className={fieldCls} dir="ltr" />
                {editTarget.status === "approve" && amountChanged && (
                  <p className="mt-2 text-xs text-amber-600">الطلب مقبول مسبقاً، سيتم تعديل رصيد محفظة المستخدم بالفرق تلقائياً.</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-200 mb-2">العملة</label>
                <select value={editCurrency} onChange={(e) => setEditCurrency(e.target.value)} className={fieldCls}>
                  {!editCurrency && <option value="">{editTarget.currency_ar_name || "اختر العملة"}</option>}
                  {currencies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.ar_name}
                    </option>
                  ))}
                  {editCurrency && !currencies.some((c) => String(c.id) === editCurrency) && (
                    <option value={editCurrency}>{editTarget.currency_ar_name || editTarget.currency_name || editCurrency}</option>
                  )}
                </select>
              </div>
              <p className="text-xs text-slate-500">وسيلة الدفع: {editTarget.payment_method_name || "-"}</p>
              {editTarget.status === "reject" && (
                <div>
                  <label className="block text-sm font-bold text-slate-700 dark:text-slate-200 mb-2">سبب الرفض</label>
                  <textarea value={editReason} onChange={(e) => setEditReason(e.target.value)} rows={3} className={fieldCls} />
                </div>
              )}
            </div>
          )}
        </Modal>

        <DeleteModal
          isOpen={Boolean(deleteTarget)}
          itemName={deleteTarget ? `طلب #${deleteTarget.id} (${formatAmount(deleteTarget)})` : ""}
          isDeleting={deleteMutation.isPending}
          onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
          onClose={() => setDeleteTarget(null)}
        />
      </div>
    </RoleGuard>
  );
}
