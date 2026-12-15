"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Save } from "lucide-react";
import { adminService } from "@/services/admin.service";
import type { UserOrderItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { BackHeader } from "@/components/ui/BackHeader";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { SavingOverlay } from "@/components/ui/SavingOverlay";

interface SubscriberOrderFormProps {
  mode: "add" | "edit";
  userId: string;
  orderId?: string;
  initialOrder?: UserOrderItem;
}

export const SubscriberOrderForm: React.FC<SubscriberOrderFormProps> = ({
  mode,
  userId,
  orderId,
  initialOrder,
}) => {
  const router = useRouter();

  const listsQuery = useQuery({
    queryKey: ["users", "create-lists"],
    queryFn: adminService.users.getCreateLists,
  });

  const [type, setType] = useState(initialOrder?.type || "fixed-price");
  const [startDate, setStartDate] = useState(initialOrder?.start_subscription_date || "");
  const [durationType, setDurationType] = useState(initialOrder?.duration_type || "month");
  const [duration, setDuration] = useState(String(initialOrder?.duration ?? ""));
  const [paymentType, setPaymentType] = useState(initialOrder?.payment_type || "cash");
  const [employeeGender, setEmployeeGender] = useState(initialOrder?.employee_gender || "male");
  const [isPaid, setIsPaid] = useState(initialOrder?.is_paid || "paid");
  const [usersCount, setUsersCount] = useState(String(initialOrder?.users_count ?? ""));
  const [total, setTotal] = useState(String(initialOrder?.total ?? ""));
  const [currencyId, setCurrencyId] = useState(String(initialOrder?.currency_id ?? ""));
  const [offerId, setOfferId] = useState(String(initialOrder?.offer_id ?? ""));
  const [paymentMethod, setPaymentMethod] = useState(initialOrder?.payment_method || "");
  const [paymentMethodType, setPaymentMethodType] = useState(
    initialOrder?.payment_method_type || "link"
  );
  const [paymentDescription, setPaymentDescription] = useState(
    initialOrder?.payment_description || ""
  );

  const backHref = `/dashboard/users/usersubscribers/${userId}`;

  const saveMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append("user_id", userId);
      if (mode === "edit" && orderId) fd.append("order_id", orderId);
      fd.append("type", type);
      fd.append("start_subscription_date", startDate);
      fd.append("duration_type", durationType);
      fd.append("duration", duration);
      fd.append("payment_type", paymentType);
      fd.append("employee_gender", employeeGender);
      fd.append("is_paid", isPaid);

      if (type === "fixed-price") {
        if (usersCount) fd.append("users_count", usersCount);
        if (total) fd.append("total", total);
        if (currencyId) fd.append("currency_id", currencyId);
      } else if (offerId) {
        fd.append("offer_id", offerId);
      }

      if (isPaid === "not_paid") {
        if (paymentMethod) fd.append("payment_method", paymentMethod);
        if (paymentMethodType) fd.append("payment_method_type", paymentMethodType);
        if (paymentDescription) fd.append("payment_description", paymentDescription);
      }

      if (mode === "edit") {
        await adminService.users.editOrder(fd);
      } else {
        await adminService.users.saveOrder(fd);
      }
    },
    onSuccess: () => {
      toast.success(mode === "edit" ? "تم تعديل الاشتراك بنجاح" : "تم إضافة الاشتراك بنجاح");
      router.push(backHref);
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const offers = listsQuery.data?.offers ?? [];
  const currencies = listsQuery.data?.currencies ?? [];

  return (
    <RoleGuard allowedRoles={["admin", "employee"]}>
      <div className="w-full space-y-6">
        <BackHeader
          title={mode === "edit" ? "تعديل الاشتراك" : "إضافة اشتراك جديد"}
          backHref={backHref}
        />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="w-full bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 md:p-8 shadow-sm space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <Select
              label="نوع الاشتراك"
              required
              value={type}
              onChange={(e) => setType(e.target.value)}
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
              label="طريقة الدفع"
              required
              value={paymentType}
              onChange={(e) => setPaymentType(e.target.value)}
              options={[
                { label: "كاش", value: "cash" },
                { label: "كي نت", value: "key_net" },
              ]}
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
              onChange={(e) => setIsPaid(e.target.value)}
              options={[
                { label: "مدفوع", value: "paid" },
                { label: "غير مدفوع", value: "not_paid" },
              ]}
            />

            {type === "fixed-price" ? (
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
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                />
                <Select
                  label="نوع وسيلة الدفع"
                  value={paymentMethodType}
                  onChange={(e) => setPaymentMethodType(e.target.value)}
                  options={[
                    { label: "رابط", value: "link" },
                    { label: "هاتف", value: "phone" },
                  ]}
                />
                <Input
                  label="وصف الدفع"
                  value={paymentDescription}
                  onChange={(e) => setPaymentDescription(e.target.value)}
                />
              </>
            )}
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-700">
            <Button
              type="submit"
              disabled={saveMutation.isPending}
              leftIcon={<Save className="w-4 h-4" />}
            >
              حفظ الاشتراك
            </Button>
          </div>
          <SavingOverlay isOpen={saveMutation.isPending} />
        </form>
      </div>
    </RoleGuard>
  );
};
