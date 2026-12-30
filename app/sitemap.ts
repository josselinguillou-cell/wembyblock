import type { MetadataRoute } from "next";
import { LANGS } from "@/lib/i18n";
import { languages } from "@/lib/messages";
import { site } from "@/lib/site";
import { JOBS } from "@/lib/jobs";
import { PAGES } from "@/lib/pages";
import data from "@/public/data/wemby_data.json";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", ...PAGES.map((p) => `/${p}`), "/games"].flatMap((page) => {
    const alternates = { languages: Object.fromEntries(Object.entries(languages(page)).map(([l, path]) => [l, `${site.url}${path}`])) };
    return LANGS.map((lang) => ({ url: `${site.url}/${lang}${page}`, lastModified: data.updatedAt, changeFrequency: "daily" as const, priority: page ? 0.8 : 1, alternates }));
  });
  return [...pages, ...JOBS.map((j) => ({ url: `${site.url}/jeux/${j.id}.html`, changeFrequency: "monthly" as const, priority: 0.6 }))];
}
