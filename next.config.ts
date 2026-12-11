import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "mazoom.online",
      },
      {
        protocol: "https",
        hostname: "*.mazoom.online",
      },
      {
        protocol: "http",
        hostname: "mazoom.online",
      },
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
