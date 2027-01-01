"use client";

import React from "react";
import { CaseSensitive, Check, Languages, Moon, Palette, Sun, Type, X } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { THEME_COLOR_MAP, useTheme } from "@/context/ThemeContext";
import type { FontSize, ThemeColor } from "@/types";
import { ENV } from "@/constants/env";
import { cn } from "@/utils/helpers";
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
  { value: "small", badge: "A-", ar: "صغير (13px)", en: "Small (13px)" },
  { value: "medium", badge: "A", ar: "متوسط (16px)", en: "Medium (16px)" },
  { value: "large", badge: "A+", ar: "كبير (19px)", en: "Large (19px)" },
];

export const ThemeCustomizerDrawer: React.FC = () => {
  const { isDark, setDark, themeColor, setThemeColor, fontSize, setFontSize, isDrawerOpen, setDrawerOpen } =
    useTheme();
  const { locale, dir, setLocale, t } = useLocale();

  if (!isDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex"
      onClick={() => setDrawerOpen(false)}
    >
      <aside
        className={cn(
          "w-80 max-w-full h-full bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 shadow-2xl p-6 flex flex-col gap-7 overflow-y-auto",
          dir === "rtl" ? "mr-auto border-r" : "ml-auto border-l"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 text-primary">
            <Palette className="w-5 h-5" />
            <h2 className="text-base font-bold text-slate-800 dark:text-white">
              {t.dashboard.themeCustomizer}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close customizer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Light / Dark Mode */}
        <section className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.dashboard.appearance}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setDark(false)}
              className={cn(
                "flex flex-col items-center gap-2 p-3.5 rounded-xl border-2 transition-all cursor-pointer",
                !isDark
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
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
                  : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
              )}
            >
              <Moon className="w-5 h-5" />
              <span className="text-xs font-bold">{t.dashboard.darkMode}</span>
            </button>
          </div>
        </section>

        {/* Primary Accent Color */}
        <section className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.dashboard.primaryColor}
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {COLOR_OPTIONS.map((opt) => {
              const active = themeColor === opt.color;
              return (
                <button
                  key={opt.color}
                  type="button"
                  onClick={() => setThemeColor(opt.color)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 p-2.5 rounded-xl border transition-all cursor-pointer",
                    active
                      ? "border-primary bg-primary/10"
                      : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                  )}
                >
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center text-white shadow-sm"
                    style={{ backgroundColor: opt.hex }}
                  >
                    {active && <Check className="w-4 h-4" />}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    {locale === "ar" ? opt.ar : opt.en}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Font Size Scale */}
        <section className="space-y-3">
          <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <Type className="w-4 h-4" />
            <p className="text-xs font-bold uppercase tracking-wider">
              {t.dashboard.fontSize}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {FONT_OPTIONS.map((opt) => {
              const active = fontSize === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFontSize(opt.value)}
                  className={cn(
                    "py-2.5 px-2 rounded-xl border text-center transition-all cursor-pointer",
                    active
                      ? "border-primary bg-primary text-white shadow-sm"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  )}
                >
                  <div className="text-sm font-bold">{opt.badge}</div>
                  <div className="text-[10px] opacity-85">
                    {locale === "ar" ? opt.ar : opt.en}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Typeface */}
        <section className="space-y-3">
          <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <CaseSensitive className="w-4 h-4" />
            <p className="text-xs font-bold uppercase tracking-wider">{t.dashboard.fontFamily}</p>
          </div>
          <FontFamilyPicker label={t.dashboard.fontFamily} />
        </section>

        {/* Bilingual AR/EN Switcher */}
        {ENV.ENABLE_ENGLISH_UI && (
          <section className="space-y-3">
            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <Languages className="w-4 h-4" />
              <p className="text-xs font-bold uppercase tracking-wider">
                {t.dashboard.directionLabel}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setLocale("ar")}
                className={cn(
                  "py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer",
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
                  "py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer",
                  locale === "en"
                    ? "border-primary bg-primary text-white"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                )}
              >
                English (LTR)
              </button>
            </div>
          </section>
        )}
      </aside>
    </div>
  );
};
