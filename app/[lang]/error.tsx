"use client";
import { useI18n } from "@/components/site/i18n";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const { tr } = useI18n();
  return (
    <main className="wrap doc">
      <h1>{tr("site.errorTitle")}</h1>
      <p>{tr("site.errorText")}</p>
      <button className="btn" onClick={reset}>{tr("site.retry")}</button>
    </main>
  );
}
