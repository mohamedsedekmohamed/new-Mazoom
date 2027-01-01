"use client";

import { CaseSensitive, Check, Languages, LogOut, Moon, Settings, Sun, Type, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/context/LocaleContext";
import { THEME_COLOR_MAP, useTheme } from "@/context/ThemeContext";
import type { FontSize, ThemeColor } from "@/types";
import { ENV } from "@/constants/env";
import { cn } from "@/utils/helpers";
import { Button } from "@/components/ui/Button";
import { FontFamilyPicker } from "@/components/dashboard/FontFamilyPicker";

const COLOR_OPTIONS: Array<{ color: ThemeColor; hex: string; ar: string; en: string }> = [
  { color: "blue", hex: THEME_COLOR_MAP.blue.primary, ar: "أزرق", en: "Blue" },
  { color: "green", hex: THEME_COLOR_MAP.green.primary, ar: "أخضر", en: "Emerald" },
  { color: "red", hex: THEME_COLOR_MAP.red.primary, ar: "أحمر", en: "Red" },
  { color: "purple", hex: THEME_COLOR_MAP.purple.primary, ar: "بنفسجي", en: "Purple" },
  { color: "orange", hex: THEME_COLOR_MAP.orange.primary, ar: "برتقالي", en: "Orange" },
  { color: "teal", hex: THEME_COLOR_MAP.teal.primary, ar: "زيتي", en: "Teal" },
];

const FONT_OPTIONS: Array<{ value: FontSize; badge: string; ar: string; en: string }> = [
  { value: "small", badge: "ص", ar: "خط صغير", en: "Small" },
  { value: "medium", badge: "م", ar: "خط متوسط", en: "Medium" },
  { value: "large", badge: "ك", ar: "خط كبير", en: "Large" },
];

export default function ProfileSettingsPage() {
  const { user, role, logout } = useAuth();
  const { locale, setLocale, t } = useLocale();
  const { isDark, setDark, themeColor, setThemeColor, fontSize, setFontSize } = useTheme();

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center gap-2.5">
        <Settings className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
          {t.dashboard.profileAndTheme}
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Account Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-6 flex flex-col justify-between gap-6">
          <div className="flex flex-col items-center text-center pt-4">
            <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mb-4 border-4 border-primary/20">
              <User className="w-11 h-11 text-primary" />
            </div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-1">
              {user?.name || "Mazoom User"}
            </h2>
            <span className="text-xs font-bold uppercase px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
              {role || "member"}
            </span>
            {user?.email && (
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-3">{user.email}</p>
            )}
          </div>

          <Button
            variant="danger"
            onClick={logout}
            leftIcon={<LogOut className="w-4 h-4" />}
            className="w-full"
          >
            {t.auth.logoutButton}
          </Button>
        </div>

        {/* Theme Customizer Card (Inherited from @system Casher) */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-6 space-y-6">
          <h3 className="text-lg font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-700 pb-3">
            {t.dashboard.themeCustomizer}
          </h3>

          {/* Light / Dark */}
          <div className="space-y-2.5">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
              {t.dashboard.appearance}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDark(false)}
                className={cn(
                  "flex flex-col items-center gap-2 p-3.5 rounded-xl border-2 transition-all cursor-pointer",
                  !isDark
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-slate-100 dark:border-slate-700 text-slate-500"
                )}
              >
                <Sun className="w-5 h-5" />
                <span className="text-xs font-bold">{t.dashboard.lightMode}</span>
              </button>
              <button
                type="button"
                onClick={() => setDark(true)}
                className={cn(
                  "flex flex-col items-center gap-2 p-3.5 rounded-xl border-2 transition-all cursor-pointer",
                  isDark
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-slate-100 dark:border-slate-700 text-slate-500"
                )}
              >
                <Moon className="w-5 h-5" />
                <span className="text-xs font-bold">{t.dashboard.darkMode}</span>
              </button>
            </div>
          </div>

          {/* Primary Color */}
          <div className="space-y-2.5">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
              {t.dashboard.primaryColor}
            </label>
            <div className="flex flex-wrap gap-2.5 bg-slate-50 dark:bg-slate-900/50 p-3.5 rounded-xl">
              {COLOR_OPTIONS.map((opt) => {
                const active = themeColor === opt.color;
                return (
                  <button
                    key={opt.color}
                    type="button"
                    onClick={() => setThemeColor(opt.color)}
                    title={locale === "ar" ? opt.ar : opt.en}
                    className={cn(
                      "w-9 h-9 rounded-full flex items-center justify-center text-white transition-transform cursor-pointer",
                      active && "ring-2 ring-offset-2 ring-slate-400 scale-110"
                    )}
                    style={{ backgroundColor: opt.hex }}
                  >
                    {active && <Check className="w-4 h-4" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font Size */}
          <div className="space-y-2.5">
            <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <Type className="w-4 h-4" />
              <span>{t.dashboard.fontSize}</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {FONT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFontSize(opt.value)}
                  className={cn(
                    "py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer",
                    fontSize === opt.value
                      ? "border-primary bg-primary text-white"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  )}
                >
                  {locale === "ar" ? opt.ar : opt.en}
                </button>
              ))}
            </div>
          </div>

          {/* Typeface */}
          <div className="space-y-2.5">
            <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <CaseSensitive className="w-4 h-4" />
              <span>{t.dashboard.fontFamily}</span>
            </label>
            <FontFamilyPicker label={t.dashboard.fontFamily} />
          </div>

          {/* Language */}
          {ENV.ENABLE_ENGLISH_UI && (
            <div className="space-y-2.5">
              <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
                <Languages className="w-4 h-4" />
                <span>{t.dashboard.directionLabel}</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLocale("ar")}
                  className={cn(
                    "py-2.5 rounded-xl border text-xs font-bold cursor-pointer",
                    locale === "ar"
                      ? "border-primary bg-primary text-white"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  )}
                >
                  العربية (RTL)
                </button>
                <button
                  type="button"
                  onClick={() => setLocale("en")}
                  className={cn(
                    "py-2.5 rounded-xl border text-xs font-bold cursor-pointer",
                    locale === "en"
                      ? "border-primary bg-primary text-white"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  )}
                >
                  English (LTR)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
