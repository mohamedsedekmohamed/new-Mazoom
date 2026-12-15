"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {  Save, Settings } from "lucide-react";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { ADMIN_KEYS, adminService } from "@/services/admin.service";
import type { SystemSettings } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { Button } from "@/components/ui/Button";
import { ErrorFallback } from "@/components/ui/ErrorFallback";
import { Input, Textarea } from "@/components/ui/Input";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { SavingOverlay } from "@/components/ui/SavingOverlay";

const TEXT_FIELDS: Array<keyof SystemSettings> = [
  "ar_website_name",
  "en_website_name",
  "email",
  "mobile",
  "whatsapp",
  "facebook_link",
  "instgram_link",
  "twitter_link",
  "linkedin_link",
  "youtube_link",
  "ar_description",
  "en_description",
  "ar_key_words",
  "en_key_words",
  "sender_id",
  "phone_numer_id",
  "access_token",
  "kw_sender_id2",
  "kw_phone_numer_id2",
  "kw_access_token2",
  "sa_sender_id",
  "sa_phone_numer_id",
  "sa_access_token",
  "sa_sender_id2",
  "sa_phone_numer_id2",
  "sa_access_token2",
];

function SettingsFormInner({ initialData }: { initialData: SystemSettings }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SystemSettings>({
    ...initialData,
    ar_website_name: initialData.ar_website_name ?? initialData.ar_title ?? "",
    en_website_name: initialData.en_website_name ?? initialData.en_title ?? "",
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const logoPreview = useObjectUrl(logoFile);

  const mutation = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      TEXT_FIELDS.forEach((key) => {
        const val = form[key];
        if (val !== undefined && val !== null) {
          fd.append(key, String(val));
        }
      });
      if (logoFile) {
        fd.append("logo", logoFile);
      }
      return adminService.settings.update(fd);
    },
    onSuccess: () => {
      toast.success("تم تحديث إعدادات النظام بنجاح");
      void queryClient.invalidateQueries({ queryKey: ADMIN_KEYS.settings });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const handleField = (key: keyof SystemSettings, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate();
      }}
      className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 shadow-sm space-y-6"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="اسم الموقع (عربي)"
          value={form.ar_website_name ?? ""}
          onChange={(e) => handleField("ar_website_name", e.target.value)}
        />
        <Input
          label="اسم الموقع (إنجليزي)"
          value={form.en_website_name ?? ""}
          onChange={(e) => handleField("en_website_name", e.target.value)}
        />
        <Input
          label="البريد الإلكتروني الرسمي"
          type="email"
          value={form.email ?? ""}
          onChange={(e) => handleField("email", e.target.value)}
        />
        <Input
          label="رقم الجوال"
          value={form.mobile ?? ""}
          onChange={(e) => handleField("mobile", e.target.value)}
        />
        <Input
          label="رقم الواتساب"
          value={form.whatsapp ?? ""}
          onChange={(e) => handleField("whatsapp", e.target.value)}
        />
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            شعار الموقع (Logo)
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)}
            className="w-full text-sm text-slate-500 file:mr-2 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 cursor-pointer"
          />
          {logoPreview && (
            <img src={logoPreview} alt="logo preview" className="mt-2 h-16 object-contain rounded-lg border border-slate-200 dark:border-slate-600" />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Textarea
          label="الوصف (عربي)"
          value={form.ar_description ?? ""}
          onChange={(e) => handleField("ar_description", e.target.value)}
          rows={3}
        />
        <Textarea
          label="الوصف (إنجليزي)"
          value={form.en_description ?? ""}
          onChange={(e) => handleField("en_description", e.target.value)}
          rows={3}
        />
        <Input
          label="الكلمات المفتاحية (عربي)"
          value={form.ar_key_words ?? ""}
          onChange={(e) => handleField("ar_key_words", e.target.value)}
        />
        <Input
          label="الكلمات المفتاحية (إنجليزي)"
          value={form.en_key_words ?? ""}
          onChange={(e) => handleField("en_key_words", e.target.value)}
        />
      </div>

      <div className="border-t border-slate-100 dark:border-slate-700 pt-5 space-y-4">
        <h2 className="text-base font-bold text-slate-800 dark:text-white">
          روابط التواصل الاجتماعي
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="Facebook"
            value={form.facebook_link ?? ""}
            onChange={(e) => handleField("facebook_link", e.target.value)}
          />
          <Input
            label="Instagram"
            value={form.instgram_link ?? ""}
            onChange={(e) => handleField("instgram_link", e.target.value)}
          />
          <Input
            label="Twitter / X"
            value={form.twitter_link ?? ""}
            onChange={(e) => handleField("twitter_link", e.target.value)}
          />
          <Input
            label="LinkedIn"
            value={form.linkedin_link ?? ""}
            onChange={(e) => handleField("linkedin_link", e.target.value)}
          />
          <Input
            label="YouTube"
            value={form.youtube_link ?? ""}
            onChange={(e) => handleField("youtube_link", e.target.value)}
          />
        </div>
      </div>

      <div className="border-t border-slate-100 dark:border-slate-700 pt-5 space-y-4">
        <h2 className="text-base font-bold text-slate-800 dark:text-white">
          بيانات ربط واتساب الكويت (1 و 2)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="KW Sender ID 1"
            value={form.sender_id ?? ""}
            onChange={(e) => handleField("sender_id", e.target.value)}
          />
          <Input
            label="KW Phone Number ID 1"
            value={form.phone_numer_id ?? ""}
            onChange={(e) => handleField("phone_numer_id", e.target.value)}
          />
          <Input
            label="KW Access Token 1"
            value={form.access_token ?? ""}
            onChange={(e) => handleField("access_token", e.target.value)}
          />
          <Input
            label="KW Sender ID 2"
            value={form.kw_sender_id2 ?? ""}
            onChange={(e) => handleField("kw_sender_id2", e.target.value)}
          />
          <Input
            label="KW Phone Number ID 2"
            value={form.kw_phone_numer_id2 ?? ""}
            onChange={(e) => handleField("kw_phone_numer_id2", e.target.value)}
          />
          <Input
            label="KW Access Token 2"
            value={form.kw_access_token2 ?? ""}
            onChange={(e) => handleField("kw_access_token2", e.target.value)}
          />
        </div>
      </div>

      <div className="border-t border-slate-100 dark:border-slate-700 pt-5 space-y-4">
        <h2 className="text-base font-bold text-slate-800 dark:text-white">
          بيانات ربط واتساب السعودية (1 و 2)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="SA Sender ID 1"
            value={form.sa_sender_id ?? ""}
            onChange={(e) => handleField("sa_sender_id", e.target.value)}
          />
          <Input
            label="SA Phone Number ID 1"
            value={form.sa_phone_numer_id ?? ""}
            onChange={(e) => handleField("sa_phone_numer_id", e.target.value)}
          />
          <Input
            label="SA Access Token 1"
            value={form.sa_access_token ?? ""}
            onChange={(e) => handleField("sa_access_token", e.target.value)}
          />
          <Input
            label="SA Sender ID 2"
            value={form.sa_sender_id2 ?? ""}
            onChange={(e) => handleField("sa_sender_id2", e.target.value)}
          />
          <Input
            label="SA Phone Number ID 2"
            value={form.sa_phone_numer_id2 ?? ""}
            onChange={(e) => handleField("sa_phone_numer_id2", e.target.value)}
          />
          <Input
            label="SA Access Token 2"
            value={form.sa_access_token2 ?? ""}
            onChange={(e) => handleField("sa_access_token2", e.target.value)}
          />
        </div>
      </div>

      <div className="flex justify-end pt-3">
        <Button
          type="submit"
          disabled={mutation.isPending}
          leftIcon={<Save className="w-4 h-4" />}
        >
          حفظ الإعدادات
        </Button>
      </div>
      <SavingOverlay isOpen={mutation.isPending} />
    </form>
  );
}

export default function SystemSettingsPage() {
  const settingsQuery = useQuery({
    queryKey: ADMIN_KEYS.settings,
    queryFn: adminService.settings.get,
  });

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <div className="w-full space-y-6">
        <div className="flex items-center gap-2.5 text-primary">
          <Settings className="w-6 h-6" />
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
            إعدادات النظام وربط واتساب
          </h1>
        </div>

        {settingsQuery.isLoading ? (
          <LoadingSpinner text="جاري تحميل الإعدادات..." />
        ) : settingsQuery.isError ? (
          <ErrorFallback
            error={settingsQuery.error}
            onRetry={() => void settingsQuery.refetch()}
          />
        ) : (
          <SettingsFormInner
            key={settingsQuery.data?.id ?? "loaded"}
            initialData={settingsQuery.data ?? {}}
          />
        )}
      </div>
    </RoleGuard>
  );
}
