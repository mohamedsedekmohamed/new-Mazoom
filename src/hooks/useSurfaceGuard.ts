"use client";

import { useEffect } from "react";

/**
 * Forces the isolated landing surface on <html> so Dashboard theme preferences
 * (dark mode, custom primary color, font scaling) never bleed into public pages.
 */
export function useLandingSurfaceIsolation(): void {
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-surface", "landing");
    root.classList.remove("dark");
    root.style.removeProperty("--color-primary");
    root.style.removeProperty("--color-primary-dark");
    root.style.setProperty("--font-size-base", "16px");
    root.style.removeProperty("--font-app");
  }, []);
}
