"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { CheckCircle2, QrCode, RotateCcw, ScanLine } from "lucide-react";
import { guestsService } from "@/services/guests.service";
import type { ScanDataResponse } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { CameraQrScanner } from "@/components/events/workspace/CameraQrScanner";
import { ScanWelcome, type ScanWelcomeData } from "@/components/events/workspace/ScanWelcome";

/** A seat number worth showing (0 / empty means none was assigned) */
const seatText = (v: unknown): string | null => {
  const s = v === null || v === undefined ? "" : String(v).trim();
  return s && s !== "0" ? s : null;
};

export const QrScannerTab: React.FC<{ eventId: string; isCustom?: boolean; eventTitle?: string }> = ({
  eventId,
  isCustom = false,
  eventTitle,
}) => {
  const [manualCode, setManualCode] = useState("");
  const [scannedId, setScannedId] = useState<string | null>(null);
  const [scanDetails, setScanDetails] = useState<ScanDataResponse | null>(null);
  const [usersCount, setUsersCount] = useState(1);
  // The animated welcome after a confirmed entry, then a one-line reminder of the last guest
  const [welcome, setWelcome] = useState<ScanWelcomeData | null>(null);
  const [lastEntry, setLastEntry] = useState<ScanWelcomeData | null>(null);
  const closeWelcome = useCallback(() => setWelcome(null), []);

  const resetScanner = useCallback(() => {
    setScannedId(null);
    setScanDetails(null);
    setManualCode("");
    setUsersCount(1);
  }, []);

  const lookupMutation = useMutation({
    mutationFn: (qrId: string) => guestsService.fetchScanData(qrId, isCustom),
    onSuccess: (res, qrId) => {
      if (Number(res.event_id) !== Number(eventId)) {
        toast.error("هذا الكود لا يخص هذه الفعالية!");
        resetScanner();
        return;
      }
      setScannedId(qrId);
      setScanDetails(res);
      setUsersCount(Math.max(1, res.available ?? 1));
    },
    onError: (err) => {
      toast.error(parseApiError(err, "فشل في جلب بيانات الكود").message);
      resetScanner();
    },
  });

  const confirmMutation = useMutation({
    // the guest's details travel with the request: the form is cleared as soon as it succeeds
    mutationFn: (entry: { qrId: string; count: number; details: ScanDataResponse }) => {
      if (entry.count <= 0) throw new Error("يجب اختيار عدد أكبر من صفر");
      return guestsService.scanQrCode({ qr_id: entry.qrId, users_count: entry.count }, isCustom);
    },
    onSuccess: (res, { qrId, count, details }) => {
      const before = details.available;
      const data: ScanWelcomeData = {
        key: Date.now(),
        name: details.user_name || details.name || res.user?.name || `QR #${qrId}`,
        admitted: count,
        remaining: res.available ?? (typeof before === "number" ? Math.max(0, before - count) : null),
        seat: seatText(res.user?.suit_num) ?? seatText(res.user?.chair_number),
        at: new Date(),
      };
      setWelcome(data);
      setLastEntry(data);
      resetScanner();
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const extractAndLookup = useCallback(
    (rawValue: string) => {
      const match = rawValue.trim().match(/(\d+)$/);
      if (!match || !match[0]) {
        toast.error("QR غير صالح");
        return;
      }
      setWelcome(null); // the next guest's scan takes over from the welcome
      lookupMutation.mutate(match[0]);
    },
    [lookupMutation]
  );

  // Hardware keyboard-emulated QR barcode scanner support
  useEffect(() => {
    let buffer = "";
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      if (scannedId) return;

      if (e.key === "Enter") {
        if (buffer.trim()) {
          extractAndLookup(buffer);
        }
        buffer = "";
      } else if (e.key.length === 1) {
        buffer += e.key;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [scannedId, extractAndLookup]);

  return (
    <div className="w-full bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 shadow-sm space-y-5">
      <div className="flex items-center gap-2.5 text-primary">
        <QrCode className="w-6 h-6" />
        <h2 className="text-lg font-bold text-slate-800 dark:text-white">
          ماسح بطاقات الدخول (QR Scanner)
        </h2>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        امسح الكود بالكاميرا، أو استخدم قارئ الباركود الموصول بالجهاز، أو أدخل رقم الـ QR يدوياً.
      </p>

      {welcome ? (
        <ScanWelcome key={welcome.key} data={welcome} eventTitle={eventTitle} onNext={closeWelcome} />
      ) : (
        <>
          {!scanDetails && (
            <CameraQrScanner onDetected={extractAndLookup} disabled={lookupMutation.isPending} />
          )}

          {!scanDetails ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!manualCode.trim() || lookupMutation.isPending) return;
                extractAndLookup(manualCode);
              }}
              className="space-y-4"
            >
              <Input
                label="رمز / رقم الـ QR"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="امسح الكود أو أدخل الرقم..."
                required
              />
              <Button
                type="submit"
                isLoading={lookupMutation.isPending}
                leftIcon={<ScanLine className="w-4 h-4" />}
                className="w-full"
              >
                جلب بيانات الدعوة
              </Button>
            </form>
          ) : (
            <div className="animate-row-in space-y-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-white">
                    {scanDetails.user_name || scanDetails.name || `QR #${scannedId}`}
                  </p>
                  {scanDetails.event_family_name && (
                    <p className="text-xs text-slate-500">العائلة: {scanDetails.event_family_name}</p>
                  )}
                  {(scanDetails.user_mobile || scanDetails.mobile) && (
                    <p className="text-xs text-slate-500" dir="ltr">{scanDetails.user_mobile || scanDetails.mobile}</p>
                  )}
                  <p className="text-xs text-slate-500">
                    المتاح للدخول: {scanDetails.available ?? 0}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetScanner}
                  leftIcon={<RotateCcw className="w-4 h-4" />}
                >
                  مسح آخر
                </Button>
              </div>

              <Input
                label="عدد الحاضرين للدخول"
                type="number"
                min={1}
                max={Math.max(1, scanDetails.available ?? 99)}
                value={usersCount}
                onChange={(e) => setUsersCount(Math.max(1, Number(e.target.value) || 1))}
              />

              <Button
                onClick={() => scannedId && confirmMutation.mutate({ qrId: scannedId, count: usersCount, details: scanDetails })}
                isLoading={confirmMutation.isPending}
                className="w-full"
                leftIcon={<CheckCircle2 className="w-4 h-4" />}
              >
                تأكيد دخول الضيف
              </Button>
            </div>
          )}

        </>
      )}

      {!welcome && lastEntry && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 flex items-center gap-3 text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-emerald-800 dark:text-emerald-300">
            آخر دخول: <span className="font-bold">{lastEntry.name}</span> ({lastEntry.admitted})
          </p>
        </div>
      )}
    </div>
  );
};
