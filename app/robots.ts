import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

/** Pas de directive « Host » : Google la signale comme non reconnue. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin-videos", "/admin-classement", "/api/"] }, sitemap: `${site.url}/sitemap.xml` };
}
