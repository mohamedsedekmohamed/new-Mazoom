import axios, { type InternalAxiosRequestConfig } from "axios";
import { ENV } from "@/constants/env";
import { clearAuthSession, getToken } from "@/utils/authStorage";

const PUBLIC_ENDPOINTS = ["/", "/contact-us", "/ar-subscribe"] as const;

export const api = axios.create({
  baseURL: ENV.API_BASE_URL,
  timeout: 30_000,
});

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const url = config.url ?? "";
    const isPublicLanding = PUBLIC_ENDPOINTS.some(
      (ep) => url === ep || url === `${ENV.API_BASE_URL}${ep}`
    );

    // Keep public landing requests as CORS-simple requests (no custom headers or Authorization)
    if (!isPublicLanding) {
      const token = getToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      config.headers.Accept = "application/json";

      if (typeof FormData !== "undefined" && config.data instanceof FormData) {
        delete config.headers["Content-Type"];
      } else if (config.method?.toLowerCase() !== "get" && !config.headers["Content-Type"]) {
        config.headers["Content-Type"] = "application/json";
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    const requestUrl = axios.isAxiosError(error) ? error.config?.url ?? "" : "";
    const isLoginRequest = requestUrl.includes("/api/login_admin");

    // Only a signed-in session can expire: a 401 on a public guest page (no token) must not redirect to the admin login
    if (status === 401 && !isLoginRequest && typeof window !== "undefined" && getToken()) {
      clearAuthSession();
      window.dispatchEvent(new CustomEvent("auth:logout"));
    }

    return Promise.reject(error);
  }
);
