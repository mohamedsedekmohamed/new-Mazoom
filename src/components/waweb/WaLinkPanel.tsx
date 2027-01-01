"use client";

import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Copy, KeyRound, QrCode } from "lucide-react";
import { WA_WEB_KEYS, normalizeWaPhone, waWebService } from "@/services/waWeb.service";
import { parseApiError } from "@/utils/apiError";
import { cn } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { copyText } from "@/components/ui/CopyButton";

const isQrImage = (v?: string | null) => Boolean(v && v.startsWith("data:image/"));
/** YR1BTD21 → YR1B-TD21, as WhatsApp shows it */
export const formatPairingCode = (code: string) => (code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code);

type LinkMode = "qr" | "code";

interface WaLinkPanelProps {
  sessionKey: string;
  /** QR image from the status (data:image/png;base64,...) */
  qr?: string | null;
  /** Current code from the status polling */
  statusCode?: string | null;
  /** From starting the session with a phone: opens on the code */
  initialPhone?: string;
  initialCode?: string | null;
}

/**
 * Links a WhatsApp number to the session, either by scanning the QR or by the 8-character
 * pairing code (POST sessions/{key}/pairing-code). The page keeps polling the status until connected.
 */
export const WaLinkPanel: React.FC<WaLinkPanelProps> = ({ sessionKey, qr, statusCode, initialPhone = "", initialCode = null }) => {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<LinkMode>(initialCode || initialPhone ? "code" : "qr");
  const [phone, setPhone] = useState(initialPhone);
  const [requestedCode, setRequestedCode] = useState<string | null>(initialCode);
  const code = statusCode || requestedCode;

  const codeMutation = useMutation({
    mutationFn: (number: string) => waWebService.requestPairingCode(sessionKey, number),
    onSuccess: (newCode) => {
      setRequestedCode(newCode);
      if (!newCode) toast.error("لم يصل كود الربط، حاول مرة أخرى");
      void queryClient.invalidateQueries({ queryKey: WA_WEB_KEYS.status(sessionKey) });
      void queryClient.invalidateQueries({ queryKey: WA_WEB_KEYS.sessions });
    },
    onError: (err) => toast.error(parseApiError(err, "تعذر طلب كود الربط").message),
  });

  const submitPhone = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const number = normalizeWaPhone(phone);
    if (!number) return void toast.error("اكتب رقم الواتساب بكود الدولة، أرقام فقط (مثل 201034433148)");
    codeMutation.mutate(number);
  };

  const copyCode = async () => {
    if (!code) return;
    if (await copyText(code)) toast.success("تم نسخ كود الربط");
    else toast.error("فشل النسخ");
  };

  return (
    <div className="flex flex-col items-center gap-5 rounded-2xl border border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-800 p-8 text-center">
      <div role="group" aria-label="طريقة الربط" className="inline-flex gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-900/60">
        {(
          [
            { id: "qr", label: "مسح رمز QR", icon: QrCode },
            { id: "code", label: "الربط برقم الهاتف", icon: KeyRound },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => setMode(id)}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors cursor-pointer",
              mode === id ? "bg-white text-primary shadow-sm dark:bg-slate-800" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {mode === "qr" ? (
        isQrImage(qr) ? (
          <>
            <img src={qr!} alt="WhatsApp QR" className="h-64 w-64 rounded-2xl border border-slate-100 bg-white p-2" />
            <div className="space-y-1 text-sm text-slate-600 dark:text-slate-300">
              <p className="font-bold">امسح الرمز من تطبيق واتساب</p>
              <p>واتساب ← الإعدادات ← الأجهزة المرتبطة ← ربط جهاز</p>
            </div>
          </>
        ) : (
          <>
            <QrCode className="h-12 w-12 animate-pulse text-slate-300" />
            <p className="text-sm text-slate-500">جاري تجهيز رمز QR...</p>
          </>
        )
      ) : (
        <div className="w-full max-w-md space-y-5">
          <form onSubmit={submitPhone} className="flex items-end gap-2 text-start">
            <div className="flex-1">
              <Input
                label="رقم الواتساب بكود الدولة"
                name="pairing_phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="201034433148"
                inputMode="tel"
                dir="ltr"
              />
            </div>
            <Button type="submit" isLoading={codeMutation.isPending} leftIcon={<KeyRound className="h-4 w-4" />}>
              {code ? "كود جديد" : "طلب كود الربط"}
            </Button>
          </form>

          {code ? (
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-3">
                <span dir="ltr" data-testid="pairing-code" className="select-all rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 px-6 py-3 font-mono text-3xl font-bold tracking-[0.2em] text-slate-800 dark:text-white">
                  {formatPairingCode(code)}
                </span>
                <Button type="button" variant="ghost" size="sm" aria-label="نسخ كود الربط" title="نسخ كود الربط" onClick={() => void copyCode()}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <ol className="mx-auto max-w-sm list-decimal space-y-1 ps-5 text-start text-sm text-slate-600 dark:text-slate-300">
                <li>افتح واتساب على الموبايل ← الأجهزة المرتبطة</li>
                <li>اضغط ربط جهاز</li>
                <li>اختر الربط باستخدام رقم الهاتف بدلاً من ذلك</li>
                <li>اكتب الكود الظاهر هنا</li>
              </ol>
              <p className="text-xs text-slate-400">الصفحة هتتحول للمحادثات لوحدها أول ما الربط يتم.</p>
            </div>
          ) : (
            <p className="text-sm text-slate-500">اكتب الرقم اللي عايز تربطه، وهيظهر لك كود من 8 خانات تكتبه في واتساب بدل مسح الرمز.</p>
          )}
        </div>
      )}
    </div>
  );
};
