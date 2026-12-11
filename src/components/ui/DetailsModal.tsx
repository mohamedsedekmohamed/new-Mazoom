"use client";

import React from "react";
import { useLocale } from "@/context/LocaleContext";
import type { LocalizedString } from "@/types";
import { renderLocalized } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

export interface DetailItem {
  label: string;
  value: React.ReactNode | LocalizedString | null | undefined;
  fullWidth?: boolean;
}

interface DetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  details: DetailItem[];
}

function isLocalizedObject(val: unknown): val is LocalizedString {
  return typeof val === "object" && val !== null && ("ar" in val || "en" in val);
}

export const DetailsModal: React.FC<DetailsModalProps> = ({
  isOpen,
  onClose,
  title,
  details,
}) => {
  const { locale, t } = useLocale();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      footer={
        <Button variant="secondary" onClick={onClose}>
          {t.common.close}
        </Button>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {details.map((item, idx) => {
          let rendered: React.ReactNode;
          if (React.isValidElement(item.value)) {
            rendered = item.value;
          } else if (isLocalizedObject(item.value)) {
            rendered = renderLocalized(item.value, locale);
          } else {
            rendered = item.value as React.ReactNode;
          }

          return (
            <div
              key={`${item.label}-${idx}`}
              className={`bg-slate-50 dark:bg-slate-700/40 p-4 rounded-xl border border-slate-100 dark:border-slate-600 ${
                item.fullWidth ? "md:col-span-2" : ""
              }`}
            >
              <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                {item.label}
              </span>
              <div className="text-slate-800 dark:text-slate-200 font-medium break-words text-sm">
                {rendered || <span className="text-slate-400 italic">-</span>}
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
};
