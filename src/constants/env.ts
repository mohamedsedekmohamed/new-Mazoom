/**
 * Public runtime configuration. Every value here ships to the browser (NEXT_PUBLIC_*),
 * so never put secrets in it. Keys come only from the environment (.env.local / Vercel).
 */
export const ENV = {
  API_BASE_URL:
    process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "https://mazoom.online",
  /** Must be restricted to the app's domains in Google Cloud Console */
  GOOGLE_MAPS_API_KEY: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
} as const;
