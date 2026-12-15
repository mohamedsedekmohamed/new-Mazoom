"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Plus, Trash2, Tag } from "lucide-react";
import { adminService } from "@/services/admin.service";
import type { CurrencyItem } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { BackHeader } from "@/components/ui/BackHeader";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { SavingOverlay } from "@/components/ui/SavingOverlay";

interface PriceRow {
  currency_id: string;
  price: string;
  discount: string;
}

interface Props {
  mode: "add" | "edit";
  itemId?: string;
}

export function PricingForm({ mode, itemId }: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [arTitle, setArTitle] = useState("");
  const [enTitle, setEnTitle] = useState("");
  const [usersCount, setUsersCount] = useState("");
  const [prices, setPrices] = useState<PriceRow[]>([{ currency_id: "", price: "", discount: "" }]);
  const [descriptions, setDescriptions] = useState<string[]>([""]);

  // جلب العملات
  const currenciesQuery = useQuery({
    queryKey: ["pricing", "currencies"],
    queryFn: () => adminService.pricing.listWithCurrencies(),
    select: (d) => d.currencies,
  });
  const currencies: CurrencyItem[] = currenciesQuery.data ?? [];

  // جلب بيانات العنصر عند التعديل
  const detailQuery = useQuery({
    queryKey: ["pricing", "detail", itemId],
    queryFn: () => adminService.pricing.getById(itemId!),
    enabled: mode === "edit" && Boolean(itemId),
  });

  // Fill the form once when the item arrives (later refetches must not wipe unsaved edits)
  const [hydrated, setHydrated] = useState(false);
  const item = detailQuery.data;
  if (item && !hydrated) {
    setHydrated(true);
    setArTitle(item.ar_title ?? "");
    setEnTitle(item.en_title ?? "");
    setUsersCount(String(item.users_count ?? ""));
    const priceArr = Array.isArray(item.price) ? item.price : [];
    setPrices(
      priceArr.length > 0
        ? priceArr.map((p) => ({
            currency_id: String(p.currency_id),
            price: String(p.price),
            discount: String(p.discount ?? ""),
          }))
        : [{ currency_id: "", price: "", discount: "" }]
    );
    const descArr = Array.isArray(item.description) ? item.description : [];
    setDescriptions(descArr.length > 0 ? descArr : [""]);
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        ar_title: arTitle,
        en_title: enTitle,
        users_count: Number(usersCount),
        price: prices
          .filter((p) => p.currency_id && p.price)
          .map((p) => ({
            currency_id: Number(p.currency_id),
            price: Number(p.price),
            ...(p.discount ? { discount: Number(p.discount) } : {}),
          })),
        description: descriptions.filter((d) => d.trim() !== ""),
      };
      if (mode === "edit" && itemId) {
        return adminService.pricing.update(itemId, payload);
      }
      return adminService.pricing.create(payload);
    },
    onSuccess: () => {
      toast.success(mode === "edit" ? "تم تحديث الباقة بنجاح" : "تم إضافة الباقة بنجاح");
      void queryClient.invalidateQueries({ queryKey: ["pricing"] });
      router.push("/dashboard/pricing");
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const addPriceRow = () => setPrices((p) => [...p, { currency_id: "", price: "", discount: "" }]);
  const removePriceRow = (i: number) => setPrices((p) => p.filter((_, idx) => idx !== i));
  const updatePrice = (i: number, field: keyof PriceRow, value: string) =>
    setPrices((p) => p.map((row, idx) => (idx === i ? { ...row, [field]: value } : row)));

  const addDescRow = () => setDescriptions((d) => [...d, ""]);
  const removeDescRow = (i: number) => setDescriptions((d) => d.filter((_, idx) => idx !== i));
  const updateDesc = (i: number, value: string) =>
    setDescriptions((d) => d.map((v, idx) => (idx === i ? value : v)));

  const isLoading = mode === "edit" && detailQuery.isLoading;
  const isError = mode === "edit" && detailQuery.isError;

  return (
    <RoleGuard allowedRoles={["admin", "employee"]}>
      <div className="w-full max-w-3xl mx-auto space-y-6">
        <BackHeader
          title={mode === "edit" ? "تعديل خطة الأسعار" : "إضافة خطة أسعار جديدة"}
          backHref="/dashboard/pricing"
        />

        {isLoading ? (
          <LoadingSpinner text="جاري تحميل البيانات..." />
        ) : isError ? (
          <ErrorFallback error={detailQuery.error} onRetry={() => void detailQuery.refetch()} />
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate();
            }}
            className="space-y-6"
          >
            {/* العنوان */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                <Tag className="w-4 h-4 text-primary" /> معلومات الباقة
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    العنوان بالعربية <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={arTitle}
                    onChange={(e) => setArTitle(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900/50 text-slate-800 dark:text-white text-sm focus:outline-none focus:border-primary transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    العنوان بالإنجليزية
                  </label>
                  <input
                    type="text"
                    value={enTitle}
                    onChange={(e) => setEnTitle(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900/50 text-slate-800 dark:text-white text-sm focus:outline-none focus:border-primary transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    عدد الدعوات <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={usersCount}
                    onChange={(e) => setUsersCount(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900/50 text-slate-800 dark:text-white text-sm focus:outline-none focus:border-primary transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>
              </div>
            </div>

            {/* الأسعار */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  الأسعار حسب العملة <span className="text-red-500">*</span>
                </h2>
                <button
                  type="button"
                  onClick={addPriceRow}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> إضافة عملة
                </button>
              </div>

              <div className="space-y-3">
                {prices.map((row, i) => (
                  <div key={i} className="grid grid-cols-[1fr_1fr_1fr_auto] gap-3 items-end">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">العملة</label>
                      <select
                        value={row.currency_id}
                        onChange={(e) => updatePrice(i, "currency_id", e.target.value)}
                        required
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900/50 text-slate-800 dark:text-white text-sm focus:outline-none focus:border-primary transition-colors"
                      >
                        <option value="">اختر العملة</option>
                        {currencies.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.ar_name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">السعر</label>
                      <input
                        type="number"
                        min={0}
                        value={row.price}
                        onChange={(e) => updatePrice(i, "price", e.target.value)}
                        required
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900/50 text-slate-800 dark:text-white text-sm focus:outline-none focus:border-primary transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1">الخصم (اختياري)</label>
                      <input
                        type="number"
                        min={0}
                        value={row.discount}
                        onChange={(e) => updatePrice(i, "discount", e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900/50 text-slate-800 dark:text-white text-sm focus:outline-none focus:border-primary transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removePriceRow(i)}
                      disabled={prices.length === 1}
                      className="p-2.5 rounded-xl border border-red-200 dark:border-red-800 text-red-500 hover:bg-red-500 hover:text-white hover:border-red-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* الوصف / المميزات */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  مميزات الباقة <span className="text-red-500">*</span>
                </h2>
                <button
                  type="button"
                  onClick={addDescRow}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> إضافة ميزة
                </button>
              </div>

              <div className="space-y-3">
                {descriptions.map((desc, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-bold shrink-0">
                      {i + 1}
                    </span>
                    <input
                      type="text"
                      value={desc}
                      onChange={(e) => updateDesc(i, e.target.value)}
                      placeholder={`الميزة ${i + 1}`}
                      className="flex-1 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900/50 text-slate-800 dark:text-white text-sm focus:outline-none focus:border-primary transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => removeDescRow(i)}
                      disabled={descriptions.length === 1}
                      className="p-2.5 rounded-xl border border-red-200 dark:border-red-800 text-red-500 hover:bg-red-500 hover:text-white hover:border-red-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="btn-primary px-8 py-2.5 rounded-xl text-sm font-bold disabled:opacity-60 cursor-pointer"
              >
                {mode === "edit" ? "حفظ التعديلات" : "إضافة الباقة"}
              </button>
            </div>
            <SavingOverlay isOpen={saveMutation.isPending} />
          </form>
        )}
      </div>
    </RoleGuard>
  );
}
