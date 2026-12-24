"use client";

import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/utils/helpers";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  maxWidthClass = "max-w-lg",
}) => {
  const [visible, setVisible] = useState(false);
  const [mounted, setMounted] = useState(isOpen);
  const [prevOpen, setPrevOpen] = useState(isOpen);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Whether the dialog has been shown since it was last closed. The unmount timer only runs after a real close:
  // a no-op setMounted(false) while already closed leaves a pending update that React later replays over the
  // render-time setMounted(true) below, closing a freshly opened dialog a frame after it appears.
  const wasOpenRef = useRef(isOpen);

  // Sync mount/visibility with isOpen during render (no setState inside the effect)
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) setMounted(true);
    else setVisible(false);
  }

  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      // tiny delay so the browser paints the initial state before animating in
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      closeTimerRef.current = setTimeout(() => setMounted(false), 250);
    }
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!mounted) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center p-4 transition-all duration-250",
        visible
          ? "bg-black/50 backdrop-blur-sm"
          : "bg-black/0 backdrop-blur-none pointer-events-none"
      )}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={cn(
          "bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full border border-slate-200 dark:border-slate-700 flex flex-col max-h-[90vh]",
          "transition-all duration-250 ease-out",
          visible
            ? "opacity-100 scale-100 translate-y-0"
            : "opacity-0 scale-95 translate-y-4",
          maxWidthClass
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-200 hover:scale-110 active:scale-90 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        <div className="p-5 overflow-y-auto">{children}</div>

        {footer && (
          <div className="p-5 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
