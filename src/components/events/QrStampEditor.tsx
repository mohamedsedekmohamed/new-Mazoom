"use client";

import React, { useRef, useState } from "react";
import { Rnd } from "react-rnd";
import { QrCode, Trash2, Upload } from "lucide-react";
import { ENV } from "@/constants/env";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { resolveMediaUrl } from "@/utils/helpers";

export interface QrStampChangePayload {
  image?: File | null;
  qr_x: number;
  qr_y: number;
  qr_width: number;
  qr_height: number;
  imagewidth?: number;
  imageheight?: number;
}

interface QrStampEditorProps {
  label?: string;
  initialImage?: string | null;
  initialQr?: {
    qr_x?: number | null;
    qr_y?: number | null;
    qr_width?: number | null;
    qr_height?: number | null;
  };
  onChange: (payload: QrStampChangePayload) => void;
}

interface BoxState {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const QrStampEditor: React.FC<QrStampEditorProps> = ({
  label = "صورة الدعوة وموضع الـ QR Code",
  initialImage,
  initialQr,
  onChange,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [removedInitial, setRemovedInitial] = useState(false);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [rndState, setRndState] = useState<BoxState>({ x: 20, y: 20, width: 100, height: 100 });
  const [scaledPreview, setScaledPreview] = useState({
    qr_x: initialQr?.qr_x ?? 20,
    qr_y: initialQr?.qr_y ?? 20,
    qr_width: initialQr?.qr_width ?? 100,
    qr_height: initialQr?.qr_height ?? 100,
  });
  const [initializedQr, setInitializedQr] = useState(false);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const objectUrl = useObjectUrl(file);
  const previewUrl =
    objectUrl || (!removedInitial && initialImage ? resolveMediaUrl(initialImage, ENV.API_BASE_URL) : "");

  const computeScaled = (box: BoxState, dims: { width: number; height: number } | null) => {
    const imgEl = imgRef.current;
    if (!imgEl || !dims || imgEl.clientWidth === 0 || imgEl.clientHeight === 0) {
      return {
        qr_x: Math.round(box.x),
        qr_y: Math.round(box.y),
        qr_width: Math.round(box.width),
        qr_height: Math.round(box.height),
      };
    }

    const ratioX = dims.width / imgEl.clientWidth;
    const ratioY = dims.height / imgEl.clientHeight;
    return {
      qr_x: Math.round(box.x * ratioX),
      qr_y: Math.round(box.y * ratioY),
      qr_width: Math.round(box.width * ratioX),
      qr_height: Math.round(box.height * ratioY),
    };
  };

  const emitChange = (
    nextFile: File | null,
    nextBox: BoxState,
    dims: { width: number; height: number } | null
  ) => {
    const scaled = computeScaled(nextBox, dims);
    setScaledPreview(scaled);
    onChange({
      ...(nextFile ? { image: nextFile } : {}),
      ...scaled,
      ...(dims ? { imagewidth: dims.width, imageheight: dims.height } : {}),
    });
  };

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const dims = { width: img.naturalWidth, height: img.naturalHeight };
    setDimensions(dims);

    if (!initializedQr && initialQr && img.clientWidth > 0 && img.clientHeight > 0 && dims.width > 0) {
      const scaleX = img.clientWidth / dims.width;
      const scaleY = img.clientHeight / dims.height;
      const restored: BoxState = {
        x: Math.max(0, Math.round((initialQr.qr_x ?? 20) * scaleX)),
        y: Math.max(0, Math.round((initialQr.qr_y ?? 20) * scaleY)),
        width: Math.max(30, Math.round((initialQr.qr_width ?? 100) * scaleX)),
        height: Math.max(30, Math.round((initialQr.qr_height ?? 100) * scaleY)),
      };
      setRndState(restored);
      setInitializedQr(true);
      emitChange(file, restored, dims);
    } else {
      emitChange(file, rndState, dims);
    }
  };

  return (
    <div className="space-y-3 bg-slate-50 dark:bg-slate-900/40 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
      <div className="flex items-center justify-between gap-2">
        <label className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
          <QrCode className="w-4 h-4 text-primary" />
          <span>{label}</span>
        </label>

        {previewUrl && (
          <button
            type="button"
            onClick={() => {
              setFile(null);
              setRemovedInitial(true);
              setDimensions(null);
            }}
            className="text-xs font-semibold text-red-500 hover:text-red-600 inline-flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            حذف الصورة
          </button>
        )}
      </div>

      <label className="flex items-center justify-center gap-2 p-3 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-primary/60 cursor-pointer text-xs font-medium text-slate-600 dark:text-slate-300">
        <Upload className="w-4 h-4 text-primary" />
        <span>{file ? file.name : "اختر صورة الدعوة الرئيسية (PNG / JPG / WEBP)"}</span>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const chosen = e.target.files?.[0] ?? null;
            if (chosen) {
              setRemovedInitial(false);
              setFile(chosen);
              setInitializedQr(true);
            }
          }}
        />
      </label>

      {previewUrl && (
        <div className="space-y-2">
          <div
            dir="ltr"
            className="relative inline-block max-w-full overflow-hidden rounded-xl border border-slate-300 dark:border-slate-600 bg-white"
          >
            <img
              ref={imgRef}
              src={previewUrl}
              alt="QR Canvas"
              onLoad={handleImageLoad}
              className="max-h-[460px] w-auto block select-none"
            />
            <Rnd
              bounds="parent"
              size={{ width: rndState.width, height: rndState.height }}
              position={{ x: rndState.x, y: rndState.y }}
              onDragStop={(_e, d) => {
                const next = { ...rndState, x: d.x, y: d.y };
                setRndState(next);
                emitChange(file, next, dimensions);
              }}
              onResizeStop={(_e, _dir, ref, _delta, position) => {
                const next: BoxState = {
                  x: position.x,
                  y: position.y,
                  width: parseInt(ref.style.width, 10) || rndState.width,
                  height: parseInt(ref.style.height, 10) || rndState.height,
                };
                setRndState(next);
                emitChange(file, next, dimensions);
              }}
              className="border-2 border-dashed border-primary bg-primary/20 flex items-center justify-center text-[10px] font-bold text-primary select-none"
            >
              QR
            </Rnd>
          </div>

          <div className="flex flex-wrap gap-3 text-[11px] text-slate-500 dark:text-slate-400">
            <span>X: {scaledPreview.qr_x}</span>
            <span>Y: {scaledPreview.qr_y}</span>
            <span>W: {scaledPreview.qr_width}</span>
            <span>H: {scaledPreview.qr_height}</span>
            {dimensions && (
              <span>
                Image: {dimensions.width}×{dimensions.height}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
