"use client";

import React, { useRef, useState } from "react";
import { Rnd } from "react-rnd";
import { FileText, Trash2, Upload } from "lucide-react";
import { ENV } from "@/constants/env";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { resolveMediaUrl } from "@/utils/helpers";

export interface PdfBottomChangePayload {
  pdf?: File | null;
  pdf_bottom: number;
}

interface PdfBottomEditorProps {
  label?: string;
  initialImage?: string | null;
  initialPdfBottom?: number | null;
  onChange: (payload: PdfBottomChangePayload) => void;
}

export const PdfBottomEditor: React.FC<PdfBottomEditorProps> = ({
  label = "تحديد هامش PDF السفلي (pdf_bottom)",
  initialImage,
  initialPdfBottom,
  onChange,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [removedInitial, setRemovedInitial] = useState(false);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [overlaySize, setOverlaySize] = 
  useState<{ width: number; height: number }>({
    width: 120,
    height: 60,
  });
  const [posY, setPosY] = useState(20);
  const [pdfBottomPreview, setPdfBottomPreview] = useState(initialPdfBottom ?? 0);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const objectUrl = useObjectUrl(file);
  const previewUrl =
    objectUrl || (!removedInitial && initialImage ? resolveMediaUrl(initialImage, ENV.API_BASE_URL) : "");

  const calcBottom = (y: number, h: number, dims: { width: number; height: number } | null) => {
    const imgEl = imgRef.current;
    if (!imgEl || !dims || imgEl.clientHeight === 0) return initialPdfBottom ?? 0;
    const ratioY = dims.height / imgEl.clientHeight;
    const trueY = y * ratioY;
    const trueH = h * ratioY;
    return Math.max(0, Math.round(dims.height - (trueY + trueH)));
  };

  const emit = (nextFile: File | null, y: number, h: number, dims: { width: number; height: number } | null) => {
    const pdf_bottom = calcBottom(y, h, dims);
    setPdfBottomPreview(pdf_bottom);
    onChange({
      ...(nextFile ? { pdf: nextFile } : {}),
      pdf_bottom,
    });
  };

  return (
    <div className="space-y-3 bg-slate-50 dark:bg-slate-900/40 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
      <div className="flex items-center justify-between gap-2">
        <label className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" />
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
            className="text-xs font-semibold text-red-500 inline-flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> حذف
          </button>
        )}
      </div>

      <label className="flex items-center justify-center gap-2 p-3 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-600 hover:border-primary/60 cursor-pointer text-xs font-medium text-slate-600 dark:text-slate-300">
        <Upload className="w-4 h-4 text-primary" />
        <span>{file ? file.name : "اختر صورة المعاينة لحساب هامش الـ PDF"}</span>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const chosen = e.target.files?.[0] ?? null;
            if (chosen) {
              setFile(chosen);
              setRemovedInitial(false);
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
              alt="PDF Margin Canvas"
              onLoad={(e) => {
                const dims = {
                  width: e.currentTarget.naturalWidth,
                  height: e.currentTarget.naturalHeight,
                };
                setDimensions(dims);
                emit(file, posY, overlaySize.height, dims);
              }}
              className="max-h-[420px] w-auto block select-none"
            />
            <Rnd
              bounds="parent"
              enableResizing={false}
              dragAxis="y"
              size={overlaySize}
              position={{ x: 0, y: posY }}
              onDragStop={(_e, d) => {
                setPosY(d.y);
                emit(file, d.y, overlaySize.height, dimensions);
              }}
              className="border border-primary/70 bg-primary/15 flex items-center justify-center"
            >
              <img
                src="/assets/11.webp"
                alt="QR Footer Marker"
                onLoad={(e) => {
                  const nextSize = {
                    width: Math.min(200, e.currentTarget.naturalWidth || 120),
                    height: Math.min(90, e.currentTarget.naturalHeight || 60),
                  };
                  setOverlaySize(nextSize);
                  emit(file, posY, nextSize.height, dimensions);
                }}
                className="w-full h-full object-contain pointer-events-none"
              />
            </Rnd>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            pdf_bottom: <strong>{pdfBottomPreview}</strong> px
          </p>
        </div>
      )}
    </div>
  );
};
