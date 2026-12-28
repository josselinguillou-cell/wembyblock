import type { Metadata } from "next";
import { Legal } from "@/components/site/Legal";
import { isLang } from "@/lib/i18n";
import { languages, MESSAGES } from "@/lib/messages";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return { title: MESSAGES[lang].meta.legalTitle, alternates: { canonical: `/${lang}/legal`, languages: languages("/legal") }, robots: { index: false } };
}

export default function Page() {
  return <Legal />;
}
