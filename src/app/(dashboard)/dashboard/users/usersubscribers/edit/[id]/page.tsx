"use client";

import { Suspense, use } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { adminService } from "@/services/admin.service";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { SubscriberOrderForm } from "@/components/dashboard/SubscriberOrderForm";

function EditSubscriberInner({ orderId }: { orderId: string }) {
  const searchParams = useSearchParams();
  const userId = searchParams.get("userId") ?? "";

  const ordersQuery = useQuery({
    queryKey: ["user-subscribers", userId],
    queryFn: () => adminService.users.getUserOrders(userId),
    enabled: Boolean(userId),
  });

  const existingOrder = ordersQuery.data?.orders.find((o) => String(o.id) === String(orderId));

  if (userId && ordersQuery.isLoading) {
    return <LoadingSpinner text="جاري تحميل بيانات الاشتراك..." />;
  }

  return (
    <SubscriberOrderForm
      key={existingOrder?.id ?? orderId}
      mode="edit"
      userId={userId || String(existingOrder?.user_id ?? "")}
      orderId={orderId}
      initialOrder={existingOrder}
    />
  );
}

export default function EditUserSubscriberPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <EditSubscriberInner orderId={id} />
    </Suspense>
  );
}
