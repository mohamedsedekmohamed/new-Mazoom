"use client";

import React from "react";
import Link from "next/link";
import { Languages, Menu, Moon, Palette, Sun, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/context/LocaleContext";
import { useTheme } from "@/context/ThemeContext";
import { ENV } from "@/constants/env";
import { cn } from "@/utils/helpers";
import { GlobalNavbarSearch } from "@/components/dashboard/GlobalNavbarSearch";
import { NavigationProgressBar } from "@/components/dashboard/NavigationProgressBar";

interface HeaderProps {
  onMenuToggle: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onMenuToggle }) => {
  const { user, role } = useAuth();
  const { locale, dir, toggleLocale, t } = useLocale();
  const { isDark, toggleDark, setDrawerOpen } = useTheme();

  return (
    <header
      className={cn(
        "fixed top-0 z-20 h-16 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 md:px-6 flex items-center justify-between gap-4 transition-colors",
        dir === "rtl" ? "left-0 right-0 lg:right-64" : "right-0 left-0 lg:left-64"
      )}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuToggle}
          className="lg:hidden p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          aria-label="Toggle sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <GlobalNavbarSearch />
      </div>

      <div className="flex items-center gap-2">
        {/* Language Toggle (AR RTL / EN LTR) */}
        {ENV.ENABLE_ENGLISH_UI && (
          <button
            type="button"
            onClick={toggleLocale}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold transition-colors cursor-pointer"
            title={t.common.language}
          >
            <Languages className="w-4 h-4 text-primary" />
            <span>{locale === "ar" ? "EN" : "AR"}</span>
          </button>
        )}

        {/* Quick Light / Dark Mode Toggle */}
        <button
          type="button"
          onClick={toggleDark}
          className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          title={isDark ? t.dashboard.lightMode : t.dashboard.darkMode}
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Open Theme Customizer Drawer */}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="p-2 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-pointer"
          title={t.dashboard.themeCustomizer}
        >
          <Palette className="w-4 h-4" />
        </button>

        {/* Profile Pill */}
        <Link
          href="/dashboard/profile"
          className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
        >
          <div className="w-7 h-7 rounded-full bg-primary/15 text-primary flex items-center justify-center">
            <User className="w-4 h-4" />
          </div>
          <div className="hidden sm:block text-start leading-tight">
            <p className="text-xs font-bold text-slate-800 dark:text-white truncate max-w-[120px]">
              {user?.name || (role === "admin" ? "Admin" : "User")}
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 uppercase">
              {role || "member"}
            </p>
          </div>
        </Link>
      </div>

      <NavigationProgressBar />
    </header>
  );
};
