export type ThemeColor = "blue" | "green" | "red" | "purple" | "orange" | "teal";

export type FontSize = "small" | "medium" | "large";

export interface ThemeColorConfig {
  primary: string;
  dark: string;
}

export interface ThemeContextType {
  isDark: boolean;
  toggleDark: () => void;
  setDark: (value: boolean) => void;
  themeColor: ThemeColor;
  setThemeColor: (color: ThemeColor) => void;
  fontSize: FontSize;
  setFontSize: (size: FontSize) => void;
  isDrawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  mounted: boolean;
}
