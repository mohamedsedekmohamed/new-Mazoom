"use client";

import React from "react";
import { Trash2, Undo2 } from "lucide-react";

/**
 * Lets the user clear a file that already exists on the server (edit forms).
 * Drives the `deleted_<key>` = 1/0 flags the legacy EditAllEvent.jsx sent.
 */
export const RemoveExistingFile: React.FC<{
  label: string;
  hasExisting: boolean;
  removed: boolean;
  onToggle: (removed: boolean) => void;
}> = ({ label, hasExisting, removed, onToggle }) => {
  if (!hasExisting) return null;
  return (
    <button
      type="button"
      onClick={() => onToggle(!removed)}
      className={
        removed
          ? "inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 cursor-pointer"
          : "inline-flex items-center gap-1.5 text-xs font-bold text-red-500 cursor-pointer"
      }
    >
      {removed ? <Undo2 className="w-3.5 h-3.5" /> : <Trash2 className="w-3.5 h-3.5" />}
      <span>{removed ? `تراجع عن حذف ${label}` : `حذف ${label} الحالي`}</span>
    </button>
  );
};
