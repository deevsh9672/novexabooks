import type { MetadataRoute } from "next";
import { brandConfig } from "@/config/brand";

export default function robots(): MetadataRoute.Robots {
  const base = brandConfig.siteUrl.replace(/\/+$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/read", "/api/", "/access/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
