"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Package, Save } from "lucide-react";
import { eventsService } from "@/services/events.service";
import type { EventPackageDetails } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { Button } from "@/components/ui/Button";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input, Select } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

function PackageFormInner({
  eventId,
  isCustom,
  initial,
}: {
  eventId: string;
  isCustom: boolean;
  initial: EventPackageDetails;
}) {
  const queryClient = useQueryClient();
  const rawPrice = initial.package_price === "مجاناً" ? "0" : String(initial.package_price ?? 0);

  const [invitationCount, setInvitationCount] = useState(
    String(initial.invitation_count ?? 0)
  );
  const [packagePrice, setPackagePrice] = useState(rawPrice);
  const [paymentType, setPaymentType] = useState(initial.payment_type || "cash");
  const [isPaid, setIsPaid] = useState(initial.is_paid || "not_paid");

  const updateMutation = useMutation({
    mutationFn: () =>
      eventsService.updateEventPackage(
        eventId,
        {
          username: initial.user_name || "",
          phone: initial.phone || "",
          reservation_date: initial.reservation_date || initial.date || "",
          invitation_count: Number(invitationCount),
          package_price: Number(packagePrice),
          payment_type: paymentType,
          is_paid: isPaid,
        },
        isCustom
      ),
    onSuccess: () => {
      toast.success("تم تحديث بيانات الباقة بنجاح");
      void queryClient.invalidateQueries({ queryKey: ["event-package", eventId, isCustom] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        updateMutation.mutate();
      }}
      className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 space-y-5"
    >
      <div className="flex items-center gap-2 text-primary font-bold">
        <Package className="w-5 h-5" />
        <h2 className="text-lg text-slate-800 dark:text-white">بيانات باقة المناسبة</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Input label="اسم العميل" value={initial.user_name || "-"} readOnly />
        <Input label="رقم الهاتف" value={initial.phone || "-"} readOnly />
        <Input
          label="تاريخ الحجز"
          value={initial.reservation_date || initial.date || "-"}
          readOnly
        />
        <Input
          label="عدد الدعوات"
          type="number"
          required
          value={invitationCount}
          onChange={(e) => setInvitationCount(e.target.value)}
        />
        <Input
          label="سعر الباقة"
          type="number"
          required
          value={packagePrice}
          onChange={(e) => setPackagePrice(e.target.value)}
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
          label="حالة الدفع"
          required
          value={isPaid}
          onChange={(e) => setIsPaid(e.target.value)}
          options={[
            { label: "تم الدفع", value: "paid" },
            { label: "غير مدفوع", value: "not_paid" },
          ]}
        />
      </div>

      <div className="flex justify-end pt-2">
        <Button
          type="submit"
          isLoading={updateMutation.isPending}
          leftIcon={<Save className="w-4 h-4" />}
        >
          حفظ التعديلات
        </Button>
      </div>
    </form>
  );
}

type CustomPackage = EventPackageDetails & {
  title?: string;
  image?: string | null;
  address?: string;
  time?: string;
  color?: string;
  employee_gender?: string;
};

function CustomPackageCard({ item }: { item: CustomPackage }) {
  const rows: Array<[string, React.ReactNode]> = [
    ["اسم العميل", item.user_name],
    ["رقم الهاتف", item.phone],
    ["تاريخ الحجز", item.reservation_date],
    ["تاريخ المناسبة", item.date],
    ["وقت المناسبة", item.time],
    ["العنوان", item.address],
    ["عدد الدعوات", item.invitation_count],
    ["سعر الباقة", item.package_price],
    ["طريقة الدفع", item.payment_type === "key_net" ? "كي نت" : item.payment_type === "cash" ? "كاش" : item.payment_type],
    ["حالة الدفع", item.is_paid === "paid" ? "تم الدفع" : item.is_paid === "not_paid" ? "غير مدفوع" : item.is_paid],
    ["جنس الموظف", item.employee_gender === "male" ? "ذكر" : item.employee_gender === "female" ? "أنثى" : item.employee_gender],
    ["اللون", item.color],
  ];
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 space-y-5">
      <div className="flex items-center gap-2 text-primary font-bold">
        <Package className="w-5 h-5" />
        <h2 className="text-lg text-slate-800 dark:text-white">{item.title || "بيانات الباقة"}</h2>
      </div>
      {item.image && (
        <img src={item.image} alt={item.title || "package"} className="max-h-64 rounded-xl object-contain" />
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {rows.map(([label, value]) => (
          <div key={label} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50">
            <p className="text-xs text-slate-500">{label}</p>
            <p className="font-bold text-sm">{value === undefined || value === null || value === "" ? "-" : value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export const EventPackageTab: React.FC<{ eventId: string; isCustom?: boolean }> = ({
  eventId,
  isCustom = false,
}) => {
  const query = useQuery({
    queryKey: ["event-package", eventId, isCustom],
    queryFn: () => eventsService.getEventPackage(eventId, isCustom),
  });

  if (query.isLoading) return <LoadingSpinner text="جاري تحميل بيانات الباقة..." />;
  if (query.isError || !query.data) {
    return <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />;
  }

  // Legacy private-invitation Package.jsx was read-only (no update_my_package call).
  if (isCustom) return <CustomPackageCard item={query.data} />;

  return (
    <PackageFormInner
      key={`${eventId}-${query.data.invitation_count ?? 0}`}
      eventId={eventId}
      isCustom={isCustom}
      initial={query.data}
    />
  );
};
