import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/oswald";
import "../globals.css";
import { Floor } from "@/components/site/Floor";
import { I18nProvider } from "@/components/site/i18n";
import { isLang, LANGS, LOCALE, TAG } from "@/lib/i18n";
import { icons } from "@/lib/icons";
import { langParams, languages, MESSAGES } from "@/lib/messages";
import { site } from "@/lib/site";

type Props = { params: Promise<{ lang: string }> };
export const generateStaticParams = langParams;
const og = (l: keyof typeof LOCALE) => LOCALE[l].replace("-", "_");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { title, description, keywords, ogAlt } = MESSAGES[lang].meta;
  const images = [{ url: `/${lang}/og.png`, width: 1200, height: 630, alt: ogAlt, type: "image/png" }];
  return {
    metadataBase: new URL(site.url),
    title: { default: title, template: `%s | ${site.searchName}` },
    description,
    applicationName: site.searchName,
    keywords: keywords.split(", "),
    icons,
    manifest: `/${lang}/manifest.webmanifest`,
    alternates: { canonical: `/${lang}`, languages: languages() },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
    openGraph: { type: "website", locale: og(lang), alternateLocale: LANGS.filter((l) => l !== lang).map(og), siteName: site.searchName, title, description, url: `/${lang}`, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export const viewport: Viewport = { themeColor: "#07090C", colorScheme: "dark", viewportFit: "cover" };

export default async function RootLayout({ children, params }: Props & { children: React.ReactNode }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <html lang={TAG[lang]}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: site.searchName, alternateName: ["Wemby Block", site.domain], url: site.url, description: MESSAGES[lang].meta.description, inLanguage: TAG[lang] }) }} />
        <Floor />
        <I18nProvider lang={lang} messages={MESSAGES[lang]}>{children}</I18nProvider>
      </body>
    </html>
  );
}
