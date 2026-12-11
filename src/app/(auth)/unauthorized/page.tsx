"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";

export default function UnauthorizedPage() {
  const { t } = useLocale();

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center shadow-lg">
        <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 text-red-500 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h1 className="text-xl font-bold text-slate-800 dark:text-white mb-2">
          {t.auth.unauthorizedTitle}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          {t.auth.unauthorizedDesc}
        </p>
        <Link
          href="/dashboard"
          className="btn-primary inline-flex items-center justify-center px-6 py-2.5 rounded-xl text-sm font-semibold"
        >
          {t.auth.backToDashboard}
        </Link>
      </div>
    </div>
  );
}
