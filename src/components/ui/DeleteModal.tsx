"use client";

import React from "react";
import { Trash2 } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

interface DeleteModalProps {
  isOpen: boolean;
  itemName?: string;
  isDeleting?: boolean;
  onConfirm: () => void;
  onClose: () => void;
  title?: string;
  message?: string;
}

export const DeleteModal: React.FC<DeleteModalProps> = ({
  isOpen,
  itemName,
  isDeleting = false,
  onConfirm,
  onClose,
  title,
  message,
}) => {
  const { t } = useLocale();

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidthClass="max-w-sm">
      <div className="flex flex-col items-center text-center py-2">
        <div className="w-14 h-14 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4">
          <Trash2 className="w-7 h-7 text-red-500" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">
          {title || t.common.confirmDeleteTitle}
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
          {message ||
            (itemName
              ? `${t.common.confirmDeleteDesc} (${itemName})`
              : t.common.confirmDeleteDesc)}
        </p>
        <div className="flex gap-3 w-full">
          <Button
            variant="outline"
            className="flex-1"
            onClick={onClose}
            disabled={isDeleting}
          >
            {t.common.cancel}
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            onClick={onConfirm}
            isLoading={isDeleting}
          >
            {t.common.delete}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
