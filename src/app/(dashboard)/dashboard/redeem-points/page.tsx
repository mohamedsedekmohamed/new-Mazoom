"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Coins, Plus, Trash2 } from "lucide-react";
import { adminService } from "@/services/admin.service";
import type { CurrencyItem, RedeemPointWallet } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { SavingOverlay } from "@/components/ui/SavingOverlay";

interface WalletRow {
  currency_id: string;
  mony: string;
}

export default function RedeemPointsPage() {
  const queryClient = useQueryClient();

  const [point, setPoint] = useState("");
  const [wallets, setWallets] = useState<WalletRow[]>([{ currency_id: "", mony: "" }]);

  const query = useQuery({
    queryKey: ["redeem-points"],
    queryFn: () => adminService.redeemPoints.get(),
  });

  const currencies: CurrencyItem[] = query.data?.currencies ?? [];

  // Fill the form once from the saved settings (later refetches must not wipe unsaved edits)
  const [hydrated, setHydrated] = useState(false);
  const item = query.data?.Item;
  if (item && !hydrated) {
    setHydrated(true);
    setPoint(String(item.point));
    setWallets(
      item.wallet.length > 0
        ? item.wallet.map((w: RedeemPointWallet) => ({
            currency_id: String(w.currency_id),
            mony: String(w.mony),
          }))
        : [{ currency_id: "", mony: "" }]
    );
  }

  const saveMutation = useMutation({
    mutationFn: () =>
      adminService.redeemPoints.upsert({
        point: Number(point),
        wallet: wallets
          .filter((w) => w.currency_id && w.mony)
          .map((w) => ({ currency_id: Number(w.currency_id), mony: Number(w.mony) })),
      }),
    onSuccess: () => {
      toast.success("تم حفظ إعدادات استبدال النقاط بنجاح");
      void queryClient.invalidateQueries({ queryKey: ["redeem-points"] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const addRow = () => setWallets((w) => [...w, { currency_id: "", mony: "" }]);
  const removeRow = (i: number) => setWallets((w) => w.filter((_, idx) => idx !== i));
  const updateRow = (i: number, field: keyof WalletRow, value: string) =>
    setWallets((w) => w.map((row, idx) => (idx === i ? { ...row, [field]: value } : row)));

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <div className="w-full max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-2.5 text-primary">
          <Coins className="w-6 h-6" />
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">إعدادات استبدال النقاط</h1>
        </div>

        {query.isLoading ? (
          <LoadingSpinner text="جاري تحميل الإعدادات..." />
        ) : query.isError ? (
          <ErrorFallback error={query.error} onRetry={() => void query.refetch()} />
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate();
            }}
            className="space-y-5"
          >
            {/* عدد النقاط */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                عدد النقاط المطلوبة لكل وحدة استبدال <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                value={point}
                onChange={(e) => setPoint(e.target.value)}
                required
                placeholder="مثال: 100"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900/50 text-slate-800 dark:text-white text-sm focus:outline-none focus:border-primary transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <p className="mt-1.5 text-xs text-slate-400">
                كل {point || "N"} نقطة تُحوَّل إلى القيم المحددة أسفله لكل عملة.
              </p>
            </div>

            {/* قيم المحفظة لكل عملة */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  القيمة المضافة للمحفظة لكل عملة <span className="text-red-500">*</span>
                </h2>
                <button
                  type="button"
                  onClick={addRow}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> إضافة عملة
                </button>
              </div>

              <div className="space-y-3">
                {wallets.map((row, i) => (
                  <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-3 items-end">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">العملة</label>
                      <select
                        value={row.currency_id}
                        onChange={(e) => updateRow(i, "currency_id", e.target.value)}
                        required
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900/50 text-slate-800 dark:text-white text-sm focus:outline-none focus:border-primary transition-colors"
                      >
                        <option value="">اختر العملة</option>
                        {currencies.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.ar_name}{c.en_name ? ` (${c.en_name})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">
                        المبلغ المضاف للمحفظة
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={row.mony}
                        onChange={(e) => updateRow(i, "mony", e.target.value)}
                        required
                        placeholder="مثال: 10"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900/50 text-slate-800 dark:text-white text-sm focus:outline-none focus:border-primary transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeRow(i)}
                      disabled={wallets.length === 1}
                      className="p-2.5 rounded-xl border border-red-200 dark:border-red-800 text-red-500 hover:bg-red-500 hover:text-white hover:border-red-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {wallets.some((w) => w.currency_id && w.mony) && (
                <div className="mt-2 p-3 rounded-xl bg-primary/5 border border-primary/10">
                  <p className="text-xs font-semibold text-primary mb-1.5">ملخص الاستبدال:</p>
                  <div className="space-y-1">
                    {wallets
                      .filter((w) => w.currency_id && w.mony)
                      .map((w, i) => {
                        const currency = currencies.find((c) => String(c.id) === w.currency_id);
                        return (
                          <p key={i} className="text-xs text-slate-600 dark:text-slate-300">
                            كل <span className="font-bold text-primary">{point || "N"} نقطة</span> = <span className="font-bold">{w.mony}</span> {currency?.ar_name ?? ""}
                          </p>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="btn-primary px-8 py-2.5 rounded-xl text-sm font-bold disabled:opacity-60 cursor-pointer"
              >
                حفظ الإعدادات
              </button>
            </div>
            <SavingOverlay isOpen={saveMutation.isPending} />
          </form>
        )}
      </div>
    </RoleGuard>
  );
}
