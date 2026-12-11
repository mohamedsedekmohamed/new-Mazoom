"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/context/LocaleContext";
import type { UserRole } from "@/types";
import { Button } from "@/components/ui/Button";

function getRoleRedirectPath(role: UserRole): string {
  if (role === "admin") return "/dashboard/manager";
  if (role === "employee") return "/dashboard/users";
  return "/dashboard/privateinvitations";
}

export default function LoginPage() {
  const router = useRouter();
  const { isAuthenticated, isHydrated, role, isLoading, loginError, login } = useAuth();
  const { dir, t } = useLocale();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!isHydrated) return;
    if (isAuthenticated && role) {
      router.replace(getRoleRedirectPath(role));
    }
  }, [isHydrated, isAuthenticated, role, router]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim() || !password || isLoading) return;

    try {
      const result = await login({
        email: email.trim(),
        password,
        remember,
      });
      toast.success(t.common.savedSuccess);
      router.replace(getRoleRedirectPath(result.role));
    } catch {
      // Handled gracefully inside AuthContext (sets loginError + shows toast)
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950 relative overflow-hidden">
      <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-primary/15 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

      <div
        className={`w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-8 relative z-10 ${
          loginError ? "animate-login-shake" : ""
        }`}
      >
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-primary transition-colors"
          >
            {dir === "rtl" ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
            <span>{t.auth.backToHome}</span>
          </Link>
        </div>

        <h1 className="text-2xl font-bold text-slate-800 dark:text-white mb-1.5">
          {t.auth.welcomeTitle}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          {t.auth.welcomeSubtitle}
        </p>

        {loginError && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-xs font-semibold text-red-600 dark:text-red-400">
            {loginError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
              {t.auth.emailLabel}
            </label>
            <div className="relative">
              <Mail
                className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${
                  dir === "rtl" ? "right-3.5" : "left-3.5"
                }`}
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.auth.emailPlaceholder}
                required
                className={`w-full py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 ring-primary ${
                  dir === "rtl" ? "pr-10 pl-4" : "pl-10 pr-4"
                }`}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
              {t.auth.passwordLabel}
            </label>
            <div className="relative">
              <Lock
                className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 ${
                  dir === "rtl" ? "right-3.5" : "left-3.5"
                }`}
              />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className={`w-full py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 ring-primary ${
                  dir === "rtl" ? "pr-10 pl-10" : "pl-10 pr-10"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className={`absolute top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer ${
                  dir === "rtl" ? "left-3.5" : "right-3.5"
                }`}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-1">
            <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="w-4 h-4 rounded accent-[var(--color-primary)]"
              />
              <span>{t.auth.rememberMe}</span>
            </label>

            <Link
              href="/forgot-password"
              className="text-primary font-semibold hover:underline"
            >
              {t.auth.forgotPassword}
            </Link>
          </div>

          <Button
            type="submit"
            isLoading={isLoading}
            loadingText={t.auth.loggingIn}
            className="w-full py-3 mt-2"
          >
            {t.auth.loginButton}
          </Button>
          
        </form>

       
      </div>
    </div>
  );
}
