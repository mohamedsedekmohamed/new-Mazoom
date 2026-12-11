"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CameraOff } from "lucide-react";
import { Button } from "@/components/ui/Button";

/** Minimal typing for the browser BarcodeDetector API (Chrome / Edge / Android) */
interface DetectedBarcode {
  rawValue: string;
}
interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<DetectedBarcode[]>;
}
type BarcodeDetectorCtor = new (opts?: { formats?: string[] }) => BarcodeDetectorLike;

const getDetectorCtor = (): BarcodeDetectorCtor | null =>
  typeof window !== "undefined" && "BarcodeDetector" in window
    ? (window as unknown as { BarcodeDetector: BarcodeDetectorCtor }).BarcodeDetector
    : null;

/**
 * Camera QR reader. Uses the back camera and the native BarcodeDetector.
 * Calls `onDetected` once per scan, then stops the camera (the parent re-opens it for the next guest).
 */
export const CameraQrScanner: React.FC<{ onDetected: (value: string) => void; disabled?: boolean }> = ({
  onDetected,
  disabled,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stop = useCallback(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setActive(false);
  }, []);

  useEffect(() => stop, [stop]);

  const start = async () => {
    setError(null);
    const Detector = getDetectorCtor();
    if (!Detector) {
      setError("هذا المتصفح لا يدعم قراءة QR بالكاميرا. استخدم Chrome أو Edge أو قارئ الباركود.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("الكاميرا غير متاحة. تأكد من فتح الموقع عبر https.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setActive(true);
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();

      const detector = new Detector({ formats: ["qr_code"] });
      const tick = async () => {
        if (!streamRef.current) return;
        try {
          if (video.readyState >= 2) {
            const codes = await detector.detect(video);
            const value = codes[0]?.rawValue;
            if (value) {
              stop();
              onDetected(value);
              return;
            }
          }
        } catch {
          /* frame not ready — keep scanning */
        }
        timerRef.current = window.setTimeout(() => void tick(), 250);
      };
      void tick();
    } catch (err) {
      stop();
      const name = (err as { name?: string })?.name;
      setError(
        name === "NotAllowedError"
          ? "تم رفض إذن الكاميرا. اسمح بالوصول للكاميرا من إعدادات المتصفح ثم أعد المحاولة."
          : name === "NotFoundError"
            ? "لا توجد كاميرا متصلة بهذا الجهاز."
            : "تعذر فتح الكاميرا، يرجى التحقق من الأذونات."
      );
    }
  };

  return (
    <div className="space-y-3">
      <div className={active ? "relative rounded-xl overflow-hidden bg-black aspect-square max-w-sm mx-auto" : "hidden"}>
        <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
        <div className="absolute inset-8 border-2 border-white/80 rounded-xl pointer-events-none" />
      </div>
      {error && <p className="text-sm text-red-600 text-center">{error}</p>}
      {active ? (
        <Button variant="outline" className="w-full" leftIcon={<CameraOff className="w-4 h-4" />} onClick={stop}>
          إيقاف الكاميرا
        </Button>
      ) : (
        <Button variant="secondary" className="w-full" disabled={disabled} leftIcon={<Camera className="w-4 h-4" />} onClick={() => void start()}>
          المسح بالكاميرا
        </Button>
      )}
    </div>
  );
};
