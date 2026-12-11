"use client";

import React from "react";
import { Loader2 } from "lucide-react";

interface LoadingSpinnerProps {
  text?: string;
  fullScreen?: boolean;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  text = "جاري التحميل...",
  fullScreen = false,
}) => {
  return (
    <div
      className={
        fullScreen
          ? "min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950"
          : "flex flex-col items-center justify-center py-10 gap-3"
      }
    >
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
      {text && (
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{text}</p>
      )}
    </div>
  );
};
