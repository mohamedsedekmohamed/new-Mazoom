"use client";

import React from "react";
import { Check } from "lucide-react";
import { FONT_FAMILY_MAP, useTheme } from "@/context/ThemeContext";
import type { FontFamily } from "@/types";
import { cn } from "@/utils/helpers";

const FAMILIES = Object.keys(FONT_FAMILY_MAP) as FontFamily[];

/** The dashboard typeface. Each option is written in its own font, so the choice shows what it looks like */
export const FontFamilyPicker: React.FC<{ label: string }> = ({ label }) => {
  const { fontFamily, setFontFamily } = useTheme();
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {FAMILIES.map((family) => {
        const { label: name, css } = FONT_FAMILY_MAP[family];
        const active = fontFamily === family;
        return (
          <button
            key={family}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={name}
            onClick={() => setFontFamily(family)}
            // --font-app is what every element reads its font from (globals.css), so the preview uses this typeface
            style={{ "--font-app": css } as React.CSSProperties}
            className={cn(
              "relative flex flex-col items-center gap-0.5 rounded-xl border px-2 py-2.5 transition-all cursor-pointer",
              active
                ? "border-primary bg-primary/10 text-primary ring-1 ring-primary"
                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            )}
          >
            {active && <Check className="absolute top-1.5 start-1.5 h-3.5 w-3.5" />}
            <span className="text-base font-bold leading-tight">معزوم</span>
            <span dir="ltr" className="text-[11px] opacity-80">
              {name}
            </span>
          </button>
        );
      })}
    </div>
  );
};
