import type { Metadata } from "next";
import { isLang } from "./i18n";
import { languages, MESSAGES } from "./messages";
import type { PageId } from "./pages";
import { site } from "./site";

/** Titre, description et adresses d'une page, dans la langue demandée */
export const pageMetadata = (page: PageId | "games") => async ({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> => {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { title, desc: description } = page === "games" ? MESSAGES[lang].games : MESSAGES[lang].pages[page], url = `/${lang}/${page}`, images = [{ url: `/${lang}/og.png`, width: 1200, height: 630, alt: MESSAGES[lang].meta.ogAlt, type: "image/png" }];
  return { title, description, alternates: { canonical: url, languages: languages(`/${page}`) }, openGraph: { type: "website", siteName: site.searchName, title, description, url, images }, twitter: { card: "summary_large_image", title, description, images } };
};
