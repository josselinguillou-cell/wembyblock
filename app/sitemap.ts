import type { MetadataRoute } from "next";
import data from "@/public/data/wemby_data.json";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: site.url, lastModified: data.updatedAt, changeFrequency: "daily", priority: 1 }];
}
