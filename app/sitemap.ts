import type { MetadataRoute } from "next";
import { LANGS } from "@/lib/i18n";
import { languages } from "@/lib/messages";
import { site } from "@/lib/site";
import data from "@/public/data/wemby_data.json";

export default function sitemap(): MetadataRoute.Sitemap {
  const alternates = { languages: Object.fromEntries(Object.entries(languages()).map(([l, path]) => [l, `${site.url}${path}`])) };
  return LANGS.map((lang) => ({ url: `${site.url}/${lang}`, lastModified: data.updatedAt, changeFrequency: "daily", priority: 1, alternates }));
}
