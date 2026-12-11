"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Check, Clock, Eye, Handshake, Trash2, X } from "lucide-react";
import { usePagination } from "@/hooks/usePagination";
import { adminService } from "@/services/admin.service";
import type { NegotiationDetail, NegotiationItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CrudHeader } from "@/components/ui/CrudHeader";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { DeleteModal } from "@/components/ui/DeleteModal";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

const STATUS_MAP: Record<string, { label: string; variant: "success" | "danger" | "warning" }> = {
  approve: { label: "مقبول", variant: "success" },
  reject: { label: "مرفوض", variant: "danger" },
  inprogress: { label: "قيد المتابعة", variant: "warning" },
};

export default function NegotiationPage() {
  const queryClient = useQueryClient();
  const { page, setPage, search, setSearch } = usePagination(1);

  const [detailsModal, setDetailsModal] = useState<NegotiationDetail | null>(null);
  const [acceptTarget, setAcceptTarget] = useState<NegotiationItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<NegotiationItem | null>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);

  // Accept form state
  const [subType, setSubType] = useState<"offer" | "fixed-price">("offer");
  const [startDate, setStartDate] = useState("");
  const [durationType, setDurationType] = useState("month");
  const [duration, setDuration] = useState("1");
  const [employeeGender, setEmployeeGender] = useState("male");
  const [isPaid, setIsPaid] = useState<"paid" | "not_paid">("paid");
  const [paymentType, setPaymentType] = useState("cash");
  const [usersCount, setUsersCount] = useState("");
  const [total, setTotal] = useState("");
  const [currencyId, setCurrencyId] = useState("");
  const [offerId, setOfferId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [notPaidPayType, setNotPaidPayType] = useState("link");
  const [paymentDescription, setPaymentDescription] = useState("");

  const query = useQuery({
    queryKey: ["negotiations", page, search],
    queryFn: () => adminService.negotiations.list(page, search),
  });

  const listsQuery = useQuery({
    queryKey: ["users", "create-lists"],
    queryFn: adminService.users.getCreateLists,
    enabled: Boolean(acceptTarget),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.negotiations.destroy(id),
    onSuccess: () => {
      toast.success("تم حذف المفاوضة بنجاح");
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["negotiations"] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const handleOpenDetails = async (id: number) => {
    try {
      setLoadingId(id);
      const data = await adminService.negotiations.getItem(id);
      setDetailsModal(data);
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setLoadingId(null);
    }
  };

  const handleStatusAction = async (
    item: NegotiationItem,
    status: "approve" | "reject" | "inprogress"
  ) => {
    try {
      setLoadingId(item.id);
      const fd = new FormData();
      fd.append("status", status);
      if (item.user_id) fd.append("user_id", String(item.user_id));

      if (status === "approve") {
        fd.append("type", subType);
        fd.append("start_subscription_date", startDate);
        fd.append("duration_type", durationType);
        fd.append("duration", duration);
        fd.append("employee_gender", employeeGender);
        fd.append("is_paid", isPaid);
        fd.append("payment_type", isPaid === "not_paid" ? notPaidPayType : paymentType);

        if (subType === "fixed-price") {
          if (usersCount) fd.append("users_count", usersCount);
          if (total) fd.append("total", total);
          if (currencyId) fd.append("currency_id", currencyId);
        } else if (offerId) {
          fd.append("offer_id", offerId);
        }

        if (isPaid === "not_paid") {
          if (paymentMethod) fd.append("payment_method", paymentMethod);
          if (paymentDescription) fd.append("payment_description", paymentDescription);
        }
      }

      await adminService.negotiations.updateStatus(item.id, fd);
      toast.success("تم تحديث حالة المفاوضة بنجاح");
      setAcceptTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["negotiations"] });
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setLoadingId(null);
    }
  };

  const rows = query.data?.data ?? [];

  const columns: ColumnDef<NegotiationItem>[] = [
    { header: "#", render: (_r, _i, idx) => idx },
    { header: "الاسم", accessorKey: "user_name" },
    { header: "الموبايل", render: (r) => r.user_mobile || r.mobile || "-" },
    { header: "الباقة", accessorKey: "package" },
    { header: "السعر", render: (r) => r.package_price ?? r.amount ?? "-" },
    {
      header: "الحالة",
      render: (r) => {
        const cfg = r.status ? STATUS_MAP[r.status] : undefined;
        return <Badge variant={cfg?.variant ?? "info"}>{cfg?.label ?? r.status ?? "-"}</Badge>;
      },
    },
    {
      header: "التفاصيل والإجراءات",
      render: (row) => (
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            disabled={loadingId === row.id}
            onClick={() => void handleOpenDetails(row.id)}
            className="p-2 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white transition-colors cursor-pointer"
            title="عرض التفاصيل"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={loadingId === row.id}
            onClick={() => setAcceptTarget(row)}
            className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
            title="قبول وتفعيل الاشتراك"
          >
            <Check className="w-4 h-4" />
          </button>
          {row.status !== "inprogress" && (
            <button
              type="button"
              disabled={loadingId === row.id}
              onClick={() => void handleStatusAction(row, "inprogress")}
              className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-600 hover:bg-amber-500 hover:text-white transition-colors cursor-pointer"
              title="متقدم (قيد المتابعة)"
            >
              <Clock className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            disabled={loadingId === row.id}
            onClick={() => void handleStatusAction(row, "reject")}
            className="p-2 rounded-lg bg-rose-50 dark:bg-rose-900/20 text-rose-600 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
            title="رفض"
          >
            <X className="w-4 h-4" />
          </button>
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

  const offers = listsQuery.data?.offers ?? [];
  const currencies = listsQuery.data?.currencies ?? [];

  return (
    <RoleGuard allowedRoles={["admin", "employee"]}>
      <div className="w-full space-y-5">
        <CrudHeader
          title="المفاوضات"
          icon={<Handshake className="w-6 h-6" />}
          totalCount={query.data?.meta?.total ?? rows.length}
          search={search}
          onSearchChange={setSearch}
          onRefresh={() => void query.refetch()}
        />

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

        {/* Details Modal */}
        <Modal
          isOpen={Boolean(detailsModal)}
          onClose={() => setDetailsModal(null)}
          title="تفاصيل المفاوضة"
          maxWidthClass="max-w-2xl"
        >
          {detailsModal && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 space-y-2">
                  <p className="flex justify-between">
                    <span className="text-slate-400">الاسم</span>
                    <span className="font-bold">{detailsModal.user_name || "-"}</span>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-slate-400">الموبايل</span>
                    <span>{detailsModal.user_mobile || "-"}</span>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-slate-400">الإيميل</span>
                    <span>{detailsModal.user_email || "-"}</span>
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 space-y-2">
                  <p className="flex justify-between">
                    <span className="text-slate-400">الباقة</span>
                    <span className="font-bold">
                      {detailsModal.package_ar_name || detailsModal.package || "-"}
                    </span>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-slate-400">السعر</span>
                    <span>{detailsModal.package_price ?? "-"}</span>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-slate-400">عدد المستخدمين</span>
                    <span>{detailsModal.package_users_count ?? "-"}</span>
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {Array.isArray(detailsModal.package_description) && detailsModal.package_description.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-slate-500 mb-2">مميزات الباقة</p>
                    <ul className="space-y-1">
                      {detailsModal.package_description.map((desc, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                          {desc}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </Modal>

        {/* Accept Subscription Modal */}
        <Modal
          isOpen={Boolean(acceptTarget)}
          onClose={() => setAcceptTarget(null)}
          title="استكمال بيانات القبول والاشتراك"
          maxWidthClass="max-w-3xl"
        >
          {acceptTarget && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleStatusAction(acceptTarget, "approve");
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select
                  label="نوع الاشتراك"
                  required
                  value={subType}
                  onChange={(e) => setSubType(e.target.value as "offer" | "fixed-price")}
                  options={[
                    { label: "عرض", value: "offer" },
                    { label: "سعر ثابت", value: "fixed-price" },
                  ]}
                />
                <Input
                  label="تاريخ بدء الاشتراك"
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
                <Select
                  label="نوع المدة"
                  required
                  value={durationType}
                  onChange={(e) => setDurationType(e.target.value)}
                  options={[
                    { label: "يوم", value: "day" },
                    { label: "شهر", value: "month" },
                    { label: "سنة", value: "year" },
                  ]}
                />
                <Input
                  label="المدة"
                  type="number"
                  required
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                />
                <Select
                  label="نوع الموظفين"
                  required
                  value={employeeGender}
                  onChange={(e) => setEmployeeGender(e.target.value)}
                  options={[
                    { label: "رجال", value: "male" },
                    { label: "نساء", value: "female" },
                  ]}
                />
                <Select
                  label="حالة الدفع"
                  required
                  value={isPaid}
                  onChange={(e) => setIsPaid(e.target.value as "paid" | "not_paid")}
                  options={[
                    { label: "مدفوع", value: "paid" },
                    { label: "غير مدفوع", value: "not_paid" },
                  ]}
                />
                <Select
                  label="طريقة الدفع"
                  required
                  value={paymentType}
                  onChange={(e) => setPaymentType(e.target.value)}
                  options={[
                    { label: "كاش", value: "cash" },
                    { label: "كي نت", value: "key_net" },
                  ]}
                />

                {subType === "fixed-price" ? (
                  <>
                    <Input
                      label="عدد المستخدمين"
                      type="number"
                      required
                      value={usersCount}
                      onChange={(e) => setUsersCount(e.target.value)}
                    />
                    <Input
                      label="الإجمالي"
                      type="number"
                      required
                      value={total}
                      onChange={(e) => setTotal(e.target.value)}
                    />
                    <Select
                      label="العملة"
                      required
                      value={currencyId}
                      onChange={(e) => setCurrencyId(e.target.value)}
                      options={currencies.map((c) => ({
                        label: `${c.ar_name} (${c.en_name ?? ""})`,
                        value: String(c.id),
                      }))}
                    />
                  </>
                ) : (
                  <Select
                    label="العرض"
                    required
                    value={offerId}
                    onChange={(e) => setOfferId(e.target.value)}
                    options={offers.map((o) => ({
                      label: `${o.ar_name} - السعر: ${o.price ?? 0} - عدد: ${o.users_count ?? 0}`,
                      value: String(o.id),
                    }))}
                  />
                )}

                {isPaid === "not_paid" && (
                  <>
                    <Input
                      label="وسيلة الدفع"
                      required
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    />
                    <Select
                      label="نوع الدفع"
                      required
                      value={notPaidPayType}
                      onChange={(e) => setNotPaidPayType(e.target.value)}
                      options={[
                        { label: "لينك", value: "link" },
                        { label: "هاتف", value: "phone" },
                      ]}
                    />
                    <Input
                      label="وصف الدفع"
                      required
                      value={paymentDescription}
                      onChange={(e) => setPaymentDescription(e.target.value)}
                    />
                  </>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" onClick={() => setAcceptTarget(null)}>
                  إلغاء
                </Button>
                <Button type="submit" isLoading={loadingId === acceptTarget.id}>
                  تأكيد القبول
                </Button>
              </div>
            </form>
          )}
        </Modal>

        <DeleteModal
          isOpen={Boolean(deleteTarget)}
          itemName={deleteTarget?.user_name || `#${deleteTarget?.id ?? ""}`}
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
