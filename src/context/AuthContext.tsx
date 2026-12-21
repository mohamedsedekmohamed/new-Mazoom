"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { authService } from "@/services/auth.service";
import type {
  AuthContextType,
  AuthSession,
  LoginPayload,
  LoginResponse,
  UserRole,
} from "@/types";
import { parseApiError } from "@/utils/apiError";
import { clearAuthSession, getStoredSession, saveAuthSession } from "@/utils/authStorage";
import { disconnectEcho } from "@/lib/echo";

const AuthContext = createContext<AuthContextType | null>(null);

const authListeners = new Set<() => void>();
const emptySubscribe = () => () => {};
const SERVER_SESSION: AuthSession = {
  token: null,
  role: null,
  negotationStatus: null,
  user: null,
};

let cachedRawSignature = "";
let cachedSession: AuthSession = SERVER_SESSION;

function getAuthSnapshot(): AuthSession {
  const next = getStoredSession();
  const sig = `${next.token ?? ""}|${next.role ?? ""}|${next.negotationStatus ?? ""}|${
    next.user?.id ?? ""
  }`;
  if (sig !== cachedRawSignature) {
    cachedRawSignature = sig;
    cachedSession = next;
  }
  return cachedSession;
}

function subscribeAuth(callback: () => void): () => void {
  authListeners.add(callback);
  const onStorage = () => callback();
  window.addEventListener("storage", onStorage);
  return () => {
    authListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function notifyAuth(): void {
  cachedRawSignature = "";
  authListeners.forEach((cb) => cb());
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const session = useSyncExternalStore(
    subscribeAuth,
    getAuthSnapshot,
    () => SERVER_SESSION
  );

  // When the session ends or changes (logout, expired token, logout in another tab, another user signing in),
  // drop everything cached for the previous user and close their realtime socket, so nothing of theirs is shown.
  const queryClient = useQueryClient();
  const previousToken = useRef(session.token);
  useEffect(() => {
    const prev = previousToken.current;
    previousToken.current = session.token;
    if (prev && prev !== session.token) {
      queryClient.clear();
      void disconnectEcho();
    }
  }, [session.token, queryClient]);

  const logout = useCallback(() => {
    clearAuthSession();
    notifyAuth();
    setLoginError(null);
    router.replace("/auth/login");
  }, [router]);

  useEffect(() => {
    const handleForcedLogout = () => {
      clearAuthSession();
      notifyAuth();
      toast.error("انتهت جلستك، يرجى تسجيل الدخول مرة أخرى");
      router.replace("/auth/login");
    };

    window.addEventListener("auth:logout", handleForcedLogout);
    return () => {
      window.removeEventListener("auth:logout", handleForcedLogout);
    };
  }, [router]);

  const login = useCallback(async (payload: LoginPayload): Promise<LoginResponse> => {
    setIsLoading(true);
    setLoginError(null);

    try {
      const response = await authService.login({
        email: payload.email,
        password: payload.password,
      });

      saveAuthSession({
        token: response.token,
        role: response.role,
        remember: Boolean(payload.remember),
        user: response.user,
      });
      notifyAuth();

      return response;
    } catch (error) {
      const parsed = parseApiError(error, "فشل تسجيل الدخول، تحقق من البيانات وحاول مرة أخرى");
      setLoginError(parsed.message);
      toast.error(parsed.message);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const hasRole = useCallback(
    (allowedRoles: UserRole[]): boolean => {
      if (!session.role) return false;
      return allowedRoles.includes(session.role);
    },
    [session.role]
  );

  return (
    <AuthContext.Provider
      value={{
        user: session.user,
        role: session.role,
        token: session.token,
        negotationStatus: session.negotationStatus,
        isAuthenticated: Boolean(session.token && session.role),
        isLoading,
        isHydrated,
        loginError,
        login,
        logout,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
