"use client";
import { useEffect, useState } from "react";
import type { Ligne } from "@/lib/classement";
import { site } from "@/lib/site";
import { useI18n } from "./i18n";

/** Les trois premiers du classement général des mini-jeux. Rien ne s'affiche tant qu'il n'y a pas trois joueurs, ou si la base ne répond pas. */
export function TopThree() {
  const { tr, num } = useI18n(), [top, setTop] = useState<Ligne[]>([]);
  useEffect(() => {
    if (!site.ranking) return;
    let on = true;
    fetch("/api/classement?jeu=global").then((r) => (r.ok ? r.json() : null)).then((c: { lignes: Ligne[] } | null) => { if (on && c && c.lignes.length >= 3) setTop(c.lignes.slice(0, 3)); }).catch(() => {});
    return () => { on = false; };
  }, []);
  if (!top.length) return null;
  return (
    <section aria-labelledby="top3" className="mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h3 id="top3" className="text-2xl font-semibold sm:text-3xl">{tr("jobs.top")}</h3><a className="inline-flex min-h-11 items-center text-sm text-ink underline underline-offset-2" href="/jeux/classement.html">{tr("jobs.ranking")}</a></div>
      <ol className="mt-3 grid gap-3 sm:grid-cols-3">
        {top.map((l) => (
          <li key={l.rang} className={`card flex items-center gap-4 p-4 ${l.rang === 1 ? "border-gold/50!" : ""}`}>
            <span className={`big text-4xl ${l.rang === 1 ? "text-gold" : "text-mut"}`}>{l.rang}</span>
            <span className="min-w-0"><b className="block truncate text-lg font-medium">{l.pseudo}</b><span className="num text-sm text-mut">{num(l.note)} / {num(7000)}</span></span>
          </li>
        ))}
      </ol>
    </section>
  );
}
