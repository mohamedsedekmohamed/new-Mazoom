"use client";

import React from "react";
import { createPortal } from "react-dom";
import { Loader2 } from "lucide-react";

interface SavingOverlayProps {
  isOpen: boolean;
  message?: string;
}

/**
 * Blocking popup shown while an add/edit form is being saved.
 * Covers the page (and any open modal) so the form can't be changed or re-submitted mid-save.
 * Portaled to <body> so a transformed ancestor (e.g. the Modal panel) can't trap or clip it.
 */
export const SavingOverlay: React.FC<SavingOverlayProps> = ({
  isOpen,
  message = "جاري الحفظ...",
}) => {
  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fade-in"
      role="alertdialog"
      aria-modal="true"
      aria-busy="true"
      aria-live="assertive"
      aria-label={message}
    >
      <div className="w-full max-w-xs rounded-2xl bg-white dark:bg-slate-800 shadow-2xl p-6 flex flex-col items-center gap-4 text-center">
        <span className="flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 text-primary">
          <Loader2 className="w-7 h-7 animate-spin" />
        </span>
        <div className="space-y-1">
          <p className="font-bold text-slate-800 dark:text-white">{message}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">برجاء الانتظار حتى انتهاء العملية</p>
        </div>
        <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
          <div className="saving-progress-bar h-full w-2/5 rounded-full bg-primary" />
        </div>
      </div>
    </div>,
    document.body
  );
};
