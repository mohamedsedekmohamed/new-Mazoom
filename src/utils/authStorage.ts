import type { AuthSession, AuthUser, UserRole } from "@/types";

const TOKEN_KEY = "token";
const ROLE_KEY = "role";
const USER_KEY = "user";
const NEGOTIATION_STATUS_KEY = "negotation_status";
const LOCALE_KEY = "mazoom_locale";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function getToken(): string | null {
  if (!isBrowser()) return null;
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function getRole(): UserRole | null {
  if (!isBrowser()) return null;
  const raw = localStorage.getItem(ROLE_KEY) || sessionStorage.getItem(ROLE_KEY);
  if (raw === "admin" || raw === "employee" || raw === "scan_employee") {
    return raw;
  }
  return null;
}

export function getNegotiationStatus(): string | null {
  if (!isBrowser()) return null;
  return sessionStorage.getItem(NEGOTIATION_STATUS_KEY);
}

export function getStoredUser(): AuthUser | null {
  if (!isBrowser()) return null;
  const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function getStoredSession(): AuthSession {
  return {
    token: getToken(),
    role: getRole(),
    negotationStatus: getNegotiationStatus(),
    user: getStoredUser(),
  };
}

export function saveAuthSession(params: {
  token: string;
  role: UserRole;
  remember: boolean;
  user?: AuthUser;
}): void {
  if (!isBrowser()) return;
  clearAuthSession();

  const storage = params.remember ? localStorage : sessionStorage;
  storage.setItem(TOKEN_KEY, params.token);
  storage.setItem(ROLE_KEY, params.role);

  if (params.user) {
    storage.setItem(USER_KEY, JSON.stringify(params.user));
  }

  if (params.role === "employee" && params.user?.negotation_status !== undefined && params.user.negotation_status !== null) {
    sessionStorage.setItem(NEGOTIATION_STATUS_KEY, String(params.user.negotation_status));
  }
}

export function clearAuthSession(): void {
  if (!isBrowser()) return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROLE_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(ROLE_KEY);
  sessionStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(NEGOTIATION_STATUS_KEY);
}

export function getStoredLocale(): "ar" | "en" {
  if (!isBrowser()) return "ar";
  const value = localStorage.getItem(LOCALE_KEY);
  return value === "en" ? "en" : "ar";
}

export function saveStoredLocale(locale: "ar" | "en"): void {
  if (!isBrowser()) return;
  localStorage.setItem(LOCALE_KEY, locale);
}
