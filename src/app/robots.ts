import type { MetadataRoute } from "next";
import { ENV } from "@/constants/env";

/**
 * Crawlers may read the public site. The dashboard and login are blocked here as well as marked noindex.
 * Guest invitation pages are not blocked on purpose: they carry their own noindex tag, which crawlers must be
 * allowed to read, and blocking them could also stop link previews when an invitation is shared on WhatsApp.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/login", "/forgot-password", "/unauthorized"] },
    sitemap: `${ENV.SITE_URL}/sitemap.xml`,
  };
}
