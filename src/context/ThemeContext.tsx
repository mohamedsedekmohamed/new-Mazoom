"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import type { FontSize, ThemeColor, ThemeColorConfig, ThemeContextType } from "@/types";

export const THEME_COLOR_MAP: Record<ThemeColor, ThemeColorConfig> = {
  blue: { primary: "#3b82f6", dark: "#1d4ed8", light: "#60a5fa" },
  green: { primary: "#10b981", dark: "#047857", light: "#34d399" },
  red: { primary: "#ef4444", dark: "#b91c1c", light: "#f87171" },
  purple: { primary: "#8b5cf6", dark: "#6d28d9", light: "#a78bfa" },
  orange: { primary: "#f97316", dark: "#c2410c", light: "#fb923c" },
  teal: { primary: "#14b8a6", dark: "#0f766e", light: "#2dd4bf" },
};

export const FONT_SIZE_MAP: Record<FontSize, string> = {
  small: "13px",
  medium: "16px",
  large: "19px",
};

const STORAGE_KEYS = {
  theme: "theme",
  color: "themeColor",
  fontSize: "fontSize",
} as const;

const themeListeners = new Set<() => void>();

function subscribeTheme(callback: () => void): () => void {
  themeListeners.add(callback);
  const onStorage = () => callback();
  window.addEventListener("storage", onStorage);
  return () => {
    themeListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function notifyTheme(): void {
  themeListeners.forEach((cb) => cb());
}

const emptySubscribe = () => () => {};

function isValidThemeColor(value: string | null): value is ThemeColor {
  return value !== null && value in THEME_COLOR_MAP;
}

function isValidFontSize(value: string | null): value is FontSize {
  return value !== null && value in FONT_SIZE_MAP;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDrawerOpen, setDrawerOpen] = useState(false);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isDark = useSyncExternalStore(
    subscribeTheme,
    () => localStorage.getItem(STORAGE_KEYS.theme) === "dark",
    () => false
  );

  const themeColor = useSyncExternalStore(
    subscribeTheme,
    () => {
      const saved = localStorage.getItem(STORAGE_KEYS.color);
      return isValidThemeColor(saved) ? saved : "blue";
    },
    () => "blue" as ThemeColor
  );

  const fontSize = useSyncExternalStore(
    subscribeTheme,
    () => {
      const saved = localStorage.getItem(STORAGE_KEYS.fontSize);
      return isValidFontSize(saved) ? saved : "medium";
    },
    () => "medium" as FontSize
  );

  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    root.setAttribute("data-surface", "dashboard");
    root.classList.toggle("dark", isDark);
  }, [isDark, mounted]);

  useEffect(() => {
    if (!mounted) return;
    const { primary, dark, light } = THEME_COLOR_MAP[themeColor];
    const root = document.documentElement;
    root.style.setProperty("--color-primary", primary);
    root.style.setProperty("--color-primary-dark", dark);
    // darker on light mode, lighter on dark mode, so hover is always visibly different from the base
    root.style.setProperty("--color-primary-hover", isDark ? light : dark);
  }, [themeColor, isDark, mounted]);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.style.setProperty(
      "--font-size-base",
      FONT_SIZE_MAP[fontSize]
    );
  }, [fontSize, mounted]);

  const setDark = useCallback((value: boolean) => {
    localStorage.setItem(STORAGE_KEYS.theme, value ? "dark" : "light");
    notifyTheme();
  }, []);

  const toggleDark = useCallback(() => {
    setDark(!isDark);
  }, [isDark, setDark]);

  const setThemeColor = useCallback((color: ThemeColor) => {
    localStorage.setItem(STORAGE_KEYS.color, color);
    notifyTheme();
  }, []);

  const setFontSize = useCallback((size: FontSize) => {
    localStorage.setItem(STORAGE_KEYS.fontSize, size);
    notifyTheme();
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        isDark,
        toggleDark,
        setDark,
        themeColor,
        setThemeColor,
        fontSize,
        setFontSize,
        isDrawerOpen,
        setDrawerOpen,
        mounted,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextType {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return ctx;
}
