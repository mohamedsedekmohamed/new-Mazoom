import type { AppLocale, LocalizedString } from "@/types";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function renderLocalized(
  value: string | LocalizedString | null | undefined,
  locale: AppLocale = "ar"
): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  const preferred = locale === "ar" ? value.ar : value.en;
  return preferred || value.ar || value.en || "";
}

export function normalizeArabic(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");
}

export function matchesSearchText(target: string, query: string): boolean {
  if (!query.trim()) return true;
  return normalizeArabic(target).includes(normalizeArabic(query));
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDateReadable(value: string | null | undefined, locale: AppLocale = "ar"): string {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString(locale === "ar" ? "ar-EG" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function resolveMediaUrl(path: string | null | undefined, baseUrl: string): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("blob:") || path.startsWith("data:")) {
    return path;
  }
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

/**
 * Returns the URL only if it is an absolute http(s) link, otherwise "".
 * Use for links that come from API data (maps, external links) so a stored
 * `javascript:` / `data:` value can never become a clickable link.
 */
export function safeExternalUrl(url: string | null | undefined): string {
  if (!url) return "";
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : "";
  } catch {
    return "";
  }
}

/**
 * Chat bubble time in the viewer's local timezone: "10:50 م" for today, "16 ديسمبر، 10:50 م" for older messages.
 * Accepts ISO strings (the API sends UTC with "Z"); returns "" for empty or unparseable values.
 */
export function formatChatTime(value: string | null | undefined, now: Date = new Date(), locale = "ar-EG"): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const time = date.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
  if (date.toDateString() === now.toDateString()) return time;
  const sameYear = date.getFullYear() === now.getFullYear();
  const day = date.toLocaleDateString(locale, { day: "numeric", month: "long", ...(sameYear ? {} : { year: "numeric" }) });
  return `${day}، ${time}`;
}
