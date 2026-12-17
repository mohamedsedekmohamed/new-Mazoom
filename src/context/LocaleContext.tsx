"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import { ENV } from "@/constants/env";
import { TRANSLATIONS, type TranslationDictionary } from "@/constants/i18n";
import type { AppLocale, LayoutDirection } from "@/types";
import { getStoredLocale, saveStoredLocale } from "@/utils/authStorage";

interface LocaleContextType {
  locale: AppLocale;
  dir: LayoutDirection;
  t: TranslationDictionary;
  setLocale: (locale: AppLocale) => void;
  toggleLocale: () => void;
}

const LocaleContext = createContext<LocaleContextType | null>(null);

const listeners = new Set<() => void>();

function subscribeLocale(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = () => callback();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getLocaleSnapshot(): AppLocale {
  return ENV.ENABLE_ENGLISH_UI ? getStoredLocale() : "ar";
}

function getServerLocaleSnapshot(): AppLocale {
  return "ar";
}

export const LocaleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const locale = useSyncExternalStore(
    subscribeLocale,
    getLocaleSnapshot,
    getServerLocaleSnapshot
  );

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  const setLocale = useCallback((nextLocale: AppLocale) => {
    saveStoredLocale(nextLocale);
    listeners.forEach((cb) => cb());
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "ar" ? "en" : "ar");
  }, [locale, setLocale]);

  const dir: LayoutDirection = locale === "ar" ? "rtl" : "ltr";
  const t = TRANSLATIONS[locale];

  return (
    <LocaleContext.Provider value={{ locale, dir, t, setLocale, toggleLocale }}>
      {children}
    </LocaleContext.Provider>
  );
};

export function useLocale(): LocaleContextType {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used inside LocaleProvider");
  }
  return ctx;
}
