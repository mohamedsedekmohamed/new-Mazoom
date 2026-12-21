import type { NextConfig } from "next";

/**
 * Baseline security headers for every route.
 * - camera: QR scanner (dashboard)   - microphone: guest voice greetings
 * - geolocation: map pickers
 */
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(self), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

/** Pages that moved: old links and bookmarks keep working (307, not cached, so the paths can change again) */
const movedPages = [
  { source: "/login", destination: "/auth/login" },
  { source: "/unauthorized", destination: "/auth/unauthorized" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return movedPages.map((page) => ({ ...page, permanent: false }));
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "mazoom.online" },
      { protocol: "https", hostname: "*.mazoom.online" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
