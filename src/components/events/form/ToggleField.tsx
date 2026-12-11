"use client";

import React from "react";
import { cn } from "@/utils/helpers";

/** On/off switch — port of the legacy AddPage `type: "status"` field (مفعل / غير مفعل). */
export const ToggleField: React.FC<{
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = ({ label, checked, onChange }) => (
  <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-3">
    <div>
      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</p>
      <p className="text-xs text-slate-400">{checked ? "مفعل" : "غير مفعل"}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-7 w-12 rounded-full transition-colors cursor-pointer",
        checked ? "bg-primary" : "bg-slate-300 dark:bg-slate-600"
      )}
    >
      <span
        className={cn(
          "absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all",
          checked ? "right-1" : "right-6"
        )}
      />
    </button>
  </div>
);
