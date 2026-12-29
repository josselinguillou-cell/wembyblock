import type { MetadataRoute } from "next";
import { LANGS } from "@/lib/i18n";
import { languages } from "@/lib/messages";
import { site } from "@/lib/site";
import { PAGES } from "@/lib/pages";
import data from "@/public/data/wemby_data.json";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", ...PAGES.map((p) => `/${p}`)].flatMap((page) => {
    const alternates = { languages: Object.fromEntries(Object.entries(languages(page)).map(([l, path]) => [l, `${site.url}${path}`])) };
    return LANGS.map((lang) => ({ url: `${site.url}/${lang}${page}`, lastModified: data.updatedAt, changeFrequency: "daily" as const, priority: page ? 0.8 : 1, alternates }));
  });
}
