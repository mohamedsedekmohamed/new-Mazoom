"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { ADMIN_KEYS, adminService } from "@/services/admin.service";
import type { ReservationFilters, ReservationReport } from "@/types";
import { cn } from "@/utils/helpers";
import { ErrorFallback } from "@/components/ui/ErrorFallback";

type Group = "" | "paid_" | "not_paid_";
type Metric = "package_price" | "scan_employee_price" | "total_price_employee" | "final_price";

const GROUPS: Array<{ prefix: Group; label: string }> = [
  { prefix: "", label: "الكل" },
  { prefix: "paid_", label: "المدفوع" },
  { prefix: "not_paid_", label: "غير المدفوع" },
];

const METRICS: Array<{ key: Metric; label: string; hint: string }> = [
  { key: "package_price", label: "أسعار الباقات", hint: "مجموع سعر الباقة" },
  { key: "scan_employee_price", label: "أسعار موظفي الدخول", hint: "مجموع سعر الموظف في الحجوزات" },
  {
    key: "total_price_employee",
    label: "رواتب الموظفين",
    hint: "رواتب كل الموظفين في الفترة، وعند اختيار دولة تُحسب حصتها من الصافي",
  },
  { key: "final_price", label: "الصافي", hint: "الباقات ناقص سعر موظفي الدخول ناقص الرواتب" },
];

const num = (v: unknown) => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n.toLocaleString("en-US", { maximumFractionDigits: 2 }) : "0";
};

/** GET /admin/reservation/report with the page's filters: one table, rows = amounts, columns = all / paid / unpaid */
export const ReservationReportPanel: React.FC<{ filters: ReservationFilters }> = ({ filters }) => {
  const query = useQuery({
    queryKey: ADMIN_KEYS.reservationReport(filters),
    queryFn: () => adminService.reservations.report(filters),
    placeholderData: (prev) => prev,
  });
  const r: ReservationReport = query.data ?? {};

  if (query.isError) return <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />;

  return (
    <section
      aria-label="التقرير المالي للحجوزات"
      className={cn(
        "bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden transition-opacity",
        query.isFetching && "opacity-60"
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pt-4">
        <h2 className="text-base font-bold text-slate-800 dark:text-white">التقرير المالي</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          عدد المدعوين: <span className="font-bold text-slate-800 dark:text-white tabular-nums">{num(r.event_user_count)}</span>
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm mt-3">
          <thead>
            <tr className="text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-700">
              <th scope="col" className="text-start font-semibold px-5 py-2.5" />
              {GROUPS.map((g) => (
                <th key={g.prefix || "all"} scope="col" className="text-start font-semibold px-5 py-2.5">
                  {g.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {METRICS.map((m) => (
              <tr
                key={m.key}
                className={cn(
                  "border-b last:border-0 border-slate-100 dark:border-slate-700",
                  m.key === "final_price" && "bg-primary/5 font-bold"
                )}
              >
                <th scope="row" className="text-start font-semibold px-5 py-3 text-slate-700 dark:text-slate-200" title={m.hint}>
                  {m.label}
                </th>
                {GROUPS.map((g) => (
                  <td key={g.prefix || "all"} className="px-5 py-3 tabular-nums text-slate-800 dark:text-slate-100">
                    {query.isLoading ? "…" : num(r[`${g.prefix}${m.key}` as keyof ReservationReport])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
