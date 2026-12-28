"use client";
import { useI18n } from "@/components/site/i18n";

export default function NotFound() {
  const { lang, tr } = useI18n();
  return (
    <main className="wrap doc">
      <h1>{tr("site.notFoundTitle")}</h1>
      <p>{tr("site.notFoundText")}</p>
      <p><a href={`/${lang}`}>{tr("site.notFoundBack")}</a></p>
    </main>
  );
}
