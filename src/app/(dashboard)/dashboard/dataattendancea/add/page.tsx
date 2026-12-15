"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Save } from "lucide-react";
import { adminService } from "@/services/admin.service";
import { parseApiError } from "@/utils/apiError";
import { BackHeader } from "@/components/ui/BackHeader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { EventMultiMapPicker, type GeoPoint } from "@/components/events/EventMultiMapPicker";
import { SavingOverlay } from "@/components/ui/SavingOverlay";

export default function AddAttendanceDataPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [routerIp, setRouterIp] = useState("");
  const [locations, setLocations] = useState<GeoPoint[]>([]);

  const mutation = useMutation({
    mutationFn: () =>
      adminService.attendanceData.create({
        router_ip: routerIp.trim(),
        locations,
      }),
    onSuccess: () => {
      toast.success("تم إضافة بيانات الحضور بنجاح");
      void queryClient.invalidateQueries({ queryKey: ["crud", "attendance-data"] });
      router.push("/dashboard/dataattendancea");
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!routerIp.trim()) {
      toast.error("يرجى إدخال Router IP");
      return;
    }
    if (locations.length < 3 || locations.length > 6) {
      toast.error("يرجى تحديد من 3 إلى 6 نقاط على الخريطة");
      return;
    }
    mutation.mutate();
  };

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <div className="w-full">
        <BackHeader title="إضافة بيانات الحضور" backHref="/dashboard/dataattendancea" />

        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 shadow-sm space-y-5"
        >
          <Input
            label="Router IP"
            value={routerIp}
            onChange={(e) => setRouterIp(e.target.value)}
            placeholder="192.168.1.1"
            required
          />

          <EventMultiMapPicker value={locations} onChange={setLocations} />

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => router.push("/dashboard/dataattendancea")}>
              إلغاء
            </Button>
            <Button type="submit" disabled={mutation.isPending} leftIcon={<Save className="w-4 h-4" />}>
              حفظ
            </Button>
          </div>
          <SavingOverlay isOpen={mutation.isPending} />
        </form>
      </div>
    </RoleGuard>
  );
}
