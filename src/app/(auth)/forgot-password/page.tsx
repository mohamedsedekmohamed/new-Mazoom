"use client";

import React, { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { useLocale } from "@/context/LocaleContext";
import { authService } from "@/services/auth.service";
import { parseApiError } from "@/utils/apiError";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function ForgotPasswordPage() {
  const { t } = useLocale();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await authService.forgotPassword({ email: email.trim() });
      toast.success(t.common.savedSuccess);
      setEmail("");
    } catch (error) {
      toast.error(parseApiError(error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl p-8">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-white mb-1.5">
          {t.auth.forgotTitle}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          {t.auth.forgotSubtitle}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label={t.auth.emailLabel}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Button type="submit" isLoading={submitting} className="w-full py-3">
            {t.auth.sendResetButton}
          </Button>
        </form>

        <div className="mt-5 text-center text-xs">
          <Link href="/login" className="text-primary font-semibold hover:underline">
            {t.auth.loginLink}
          </Link>
        </div>
      </div>
    </div>
  );
}
