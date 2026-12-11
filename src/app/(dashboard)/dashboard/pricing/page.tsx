"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Tag, Plus, Trash2, Edit2 } from "lucide-react";
import Link from "next/link";
import { adminService } from "@/services/admin.service";
import type { PricingItem, CurrencyItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { ErrorFallback } from "@/components/ui/ErrorFallback";

function PricingCard({
  item,
  currencies,
  onDelete,
  isDeleting,
}: {
  item: PricingItem;
  currencies: CurrencyItem[];
  onDelete: (id: number) => void;
  isDeleting: boolean;
}) {
  const prices = Array.isArray(item.price) ? item.price : [];
  const descriptions = Array.isArray(item.description) ? item.description : [];

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col">
      <div className="p-5 flex-1">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">{item.ar_title}</h3>
            {item.en_title && (
              <p className="text-xs text-slate-400 mt-0.5">{item.en_title}</p>
            )}
          </div>
          <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary">
            {item.users_count} دعوة
          </span>
        </div>

        {prices.length > 0 && (
          <div className="space-y-2 mb-4">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">الأسعار</p>
            {prices.map((p, i) => {
              const currency = currencies.find((c) => c.id === p.currency_id);
              return (
                <div key={i} className="flex items-center justify-between text-sm bg-slate-50 dark:bg-slate-900/40 rounded-xl px-3 py-2">
                  <span className="text-slate-500 dark:text-slate-400">{currency?.ar_name ?? `عملة #${p.currency_id}`}</span>
                  <div className="flex items-center gap-2">
                    {p.discount != null && p.discount > 0 && (
                      <span className="line-through text-slate-400 text-xs">{p.price}</span>
                    )}
                    <span className="font-bold text-slate-800 dark:text-white">{p.final_price ?? p.price}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {descriptions.length > 0 && (
          <ul className="space-y-1">
            {descriptions.map((d, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                {d}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-slate-100 dark:border-slate-700 px-5 py-3 flex items-center justify-end gap-2">
        <Link
          href={`/dashboard/pricing/edit/${item.id}`}
          className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-amber-600 hover:bg-amber-500 hover:text-white transition-colors"
          title="تعديل"
        >
          <Edit2 className="w-4 h-4" />
        </Link>
        <button
          type="button"
          disabled={isDeleting}
          onClick={() => onDelete(item.id)}
          className="p-2 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-500 hover:bg-red-500 hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
          title="حذف"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function PricingAdminPage() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["pricing", "with-currencies"],
    queryFn: () => adminService.pricing.listWithCurrencies(),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.pricing.destroy(id),
    onSuccess: () => {
      toast.success("تم حذف الباقة بنجاح");
      void queryClient.invalidateQueries({ queryKey: ["pricing"] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  return (
    <RoleGuard allowedRoles={["admin", "employee"]}>
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5 text-primary">
            <Tag className="w-6 h-6" />
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white">خطط الأسعار</h1>
          </div>
          <Link
            href="/dashboard/pricing/add"
            className="btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة خطة</span>
          </Link>
        </div>

        {query.isLoading ? (
          <CardSkeleton count={4} />
        ) : query.isError ? (
          <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />
        ) : query.data?.items.length === 0 ? (
          <div className="text-center py-16 text-slate-400">لا توجد خطط أسعار بعد</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {(query.data?.items ?? []).map((item) => (
              <PricingCard
                key={item.id}
                item={item}
                currencies={query.data?.currencies ?? []}
                onDelete={(id) => deleteMutation.mutate(id)}
                isDeleting={deleteMutation.isPending}
              />
            ))}
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
