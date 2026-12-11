export const ENV = {
  API_BASE_URL:
    process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
    "https://mazoom.online",
  GOOGLE_MAPS_API_KEY:
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
    "AIzaSyDebDjdUGeUnEx_SWVXKCp0fl3Omvl4TZI",
  PUSHER_APP_KEY:
    process.env.NEXT_PUBLIC_PUSHER_APP_KEY ||
    "239duDE3289768hggdorkxsmFS234521",
  PUSHER_APP_CLUSTER: process.env.NEXT_PUBLIC_PUSHER_APP_CLUSTER || "mt1",
  PUSHER_HOST: process.env.NEXT_PUBLIC_PUSHER_HOST || "mazoom.online",
  PUSHER_PORT: Number(process.env.NEXT_PUBLIC_PUSHER_PORT || "443"),
  PUSHER_SCHEME: process.env.NEXT_PUBLIC_PUSHER_SCHEME || "https",
  AGORA_APP_ID: process.env.NEXT_PUBLIC_AGORA_APP_ID || "",
} as const;
