/**
 * Public runtime configuration. Every value here ships to the browser (NEXT_PUBLIC_*),
 * so never put secrets in it. Keys come only from the environment (.env.local / Vercel).
 */
export const ENV = {
  /** Public site address: used for SEO (canonical URLs, sitemap, link previews) */
  SITE_URL: process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || "https://www.mazoominvitations.com",
  API_BASE_URL:
    process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") || "https://mazoom.online",
  /** Must be restricted to the app's domains in Google Cloud Console */
  GOOGLE_MAPS_API_KEY: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
  /** Laravel websockets (Pusher protocol) on mazoom.online — public app key, not a secret */
  PUSHER_APP_KEY: process.env.NEXT_PUBLIC_PUSHER_APP_KEY || "239duDE3289768hggdorkxsmFS234521",
  PUSHER_APP_CLUSTER: process.env.NEXT_PUBLIC_PUSHER_APP_CLUSTER || "mt1",
  PUSHER_HOST: process.env.NEXT_PUBLIC_PUSHER_HOST || "mazoom.online",
  PUSHER_PORT: Number(process.env.NEXT_PUBLIC_PUSHER_PORT || "443"),
  PUSHER_SCHEME: process.env.NEXT_PUBLIC_PUSHER_SCHEME || "https",
  /** Socket.IO server of whatsapp-web-service (realtime QR/messages). Empty = REST polling only. */
  WA_WEB_SOCKET_URL: process.env.NEXT_PUBLIC_WA_WEB_SOCKET_URL || "",
  /**
   * English UI. Off until the UI text is translated (most screens still have Arabic text written in the components):
   * while off, the language switchers are hidden and the app always runs in Arabic (RTL).
   */
  ENABLE_ENGLISH_UI: process.env.NEXT_PUBLIC_ENABLE_ENGLISH_UI === "true",
} as const;
