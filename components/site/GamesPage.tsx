"use client";
import Link from "next/link";
import { site } from "@/lib/site";
import { JobsList } from "./Facts";
import { useI18n } from "./i18n";
import { Title } from "./ui";

/** Présentation des sept mini-jeux ; les jeux eux-mêmes sont dans public/jeux */
export function GamesPage() {
  const { tr, lang } = useI18n();
  return (
    <div className="wrap min-h-[80svh] py-8 sm:py-10">
      <Title sub={tr("games.intro")}>{tr("games.title")}</Title>
      {lang !== "fr" && <p className="note mt-3">{tr("jobs.playLang")}</p>}
      <JobsList rules />
      <p className="mt-6 flex flex-wrap gap-3"><Link className="btn" href={`/${lang}/jobs`}>{tr("jobs.open")}</Link>{site.ranking && <a className="btn" href="/jeux/classement.html">{tr("jobs.ranking")}</a>}</p>
    </div>
  );
}
