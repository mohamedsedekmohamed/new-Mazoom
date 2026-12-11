"use client";

import { use, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { usePagination } from "@/hooks/usePagination";
import { adminService } from "@/services/admin.service";
import type { AssistantLocationLog } from "@/types";
import { formatDateReadable } from "@/utils/helpers";
import { BackHeader } from "@/components/ui/BackHeader";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Modal } from "@/components/ui/Modal";
import { RoleGuard } from "@/components/dashboard/RoleGuard";

export default function AssistantLocationsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { page, setPage } = usePagination(1);
  const [coordsModal, setCoordsModal] = useState<
    Array<{ lat: number | string; lng: number | string }> | null
  >(null);

  const query = useQuery({
    queryKey: ["assistant-locations", id, page],
    queryFn: () => adminService.assistants.getLocations(id, page),
  });

  const columns: ColumnDef<AssistantLocationLog>[] = [
    { header: "#", render: (_r, _i, idx) => idx },
    { header: "IP الراوتر", render: (r) => r.router_ip || "-" },
    { header: "عدد المواقع", render: (r) => r.locations?.length ?? 0 },
    { header: "تاريخ التسجيل", render: (r) => formatDateReadable(r.created_at) },
    {
      header: "الإحداثيات",
      render: (r) => (
        <button
          type="button"
          onClick={() => setCoordsModal(r.locations ?? [])}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>عرض التفاصيل</span>
        </button>
      ),
    },
  ];

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <div className="w-full space-y-5">
        <BackHeader title="سجل مواقع الموظف" backHref="/dashboard/assistant" />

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
          />
        )}

        <Modal
          isOpen={Boolean(coordsModal)}
          onClose={() => setCoordsModal(null)}
          title="قائمة الإحداثيات المسجلة"
          maxWidthClass="max-w-lg"
        >
          {coordsModal && coordsModal.length > 0 ? (
            <div className="space-y-3 max-h-[60vh] overflow-y-auto">
              {coordsModal.map((loc, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700"
                >
                  <div className="text-xs font-mono space-x-3 space-x-reverse">
                    <span>Lat: {loc.lat}</span>
                    <span>Lng: {loc.lng}</span>
                  </div>
                  <a
                    href={`https://www.google.com/maps?q=${loc.lat},${loc.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  >
                    خريطة
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 text-center py-6">لا توجد إحداثيات مسجلة</p>
          )}
        </Modal>
      </div>
    </RoleGuard>
  );
}
