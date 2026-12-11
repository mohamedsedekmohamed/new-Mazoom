"use client";

import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { parseApiError } from "@/utils/apiError";
import { Button } from "@/components/ui/Button";

interface ErrorFallbackProps {
  error?: unknown;
  message?: string;
  onRetry?: () => void;
}

export const ErrorFallback: React.FC<ErrorFallbackProps> = ({
  error,
  message,
  onRetry,
}) => {
  const { t } = useLocale();
  const displayMessage =
    message || (error ? parseApiError(error, t.common.errorOccurred).message : t.common.errorOccurred);

  return (
    <div className="flex items-center justify-center py-14 px-4">
      <div className="max-w-sm w-full text-center bg-white dark:bg-slate-800 border border-red-100 dark:border-red-900/40 rounded-2xl p-8 shadow-sm">
        <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8 text-red-500 dark:text-red-400" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">
          {t.common.errorOccurred}
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
          {displayMessage}
        </p>
        {onRetry && (
          <Button onClick={onRetry} leftIcon={<RefreshCw className="w-4 h-4" />}>
            {t.common.retry}
          </Button>
        )}
      </div>
    </div>
  );
};
