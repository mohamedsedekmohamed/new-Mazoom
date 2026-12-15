"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Save } from "lucide-react";
import { adminService } from "@/services/admin.service";
import { parseApiError } from "@/utils/apiError";
import { BackHeader } from "@/components/ui/BackHeader";
import { Button } from "@/components/ui/Button";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { EventMultiMapPicker, type GeoPoint } from "@/components/events/EventMultiMapPicker";
import { SavingOverlay } from "@/components/ui/SavingOverlay";

function EditAttendanceDataInner({
  id,
  initialRouterIp,
  initialLocations,
}: {
  id: string;
  initialRouterIp: string;
  initialLocations: GeoPoint[];
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [routerIp, setRouterIp] = useState(initialRouterIp);
  const [locations, setLocations] = useState<GeoPoint[]>(initialLocations);

  const mutation = useMutation({
    mutationFn: () =>
      adminService.attendanceData.updatePut(id, {
        router_ip: routerIp.trim(),
        locations,
      }),
    onSuccess: () => {
      toast.success("تم تعديل بيانات الحضور بنجاح");
      void queryClient.invalidateQueries({ queryKey: ["crud", "attendance-data"] });
      router.push("/dashboard/dataattendancea");
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!routerIp.trim()) {
          toast.error("يرجى إدخال Router IP");
          return;
        }
        mutation.mutate();
      }}
      className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 shadow-sm space-y-5"
    >
      <Input
        label="Router IP"
        value={routerIp}
        onChange={(e) => setRouterIp(e.target.value)}
        required
      />

      <EventMultiMapPicker value={locations} onChange={setLocations} />

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => router.push("/dashboard/dataattendancea")}>
          إلغاء
        </Button>
        <Button
          type="submit"
          disabled={mutation.isPending}
          leftIcon={<Save className="w-4 h-4" />}
        >
          تحديث
        </Button>
      </div>
      <SavingOverlay isOpen={mutation.isPending} />
    </form>
  );
}

export default function EditAttendanceDataPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const detailQuery = useQuery({
    queryKey: ["attendance-data", "item", id],
    queryFn: () => adminService.attendanceData.getItemById(id),
  });

  if (detailQuery.isLoading) return <LoadingSpinner />;
  if (detailQuery.isError || !detailQuery.data) {
    return (
      <ErrorFallback
        error={detailQuery.error}
        onRetry={() => void detailQuery.refetch()}
      />
    );
  }

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <div className="w-full">
        <BackHeader title="تعديل بيانات الحضور" backHref="/dashboard/dataattendancea" />
        <EditAttendanceDataInner
          key={detailQuery.data.id}
          id={id}
          initialRouterIp={detailQuery.data.router_ip || ""}
          initialLocations={detailQuery.data.locations ?? []}
        />
      </div>
    </RoleGuard>
  );
}
