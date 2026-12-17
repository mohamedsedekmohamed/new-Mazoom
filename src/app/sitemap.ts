import type { MetadataRoute } from "next";
import { ENV } from "@/constants/env";

/** Public landing pages only */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/services", "/designs", "/pricing", "/about", "/contact"].map((path) => ({
    url: `${ENV.SITE_URL}${path}`,
    changeFrequency: "monthly",
    priority: path === "" ? 1 : 0.7,
  }));
}
