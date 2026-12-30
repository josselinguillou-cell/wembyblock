"use client";
import { site } from "@/lib/site";
import { useI18n } from "./i18n";
import { LangSwitch } from "./LangSwitch";

export function Legal() {
  const { lang, tr } = useI18n(), { editor, host } = site;
  const line = (label: string, value: string) => <div><dt>{label}</dt><dd>{value || tr("legal.todo")}</dd></div>;
  return (
    <main className="wrap doc">
      <div className="flex flex-wrap items-center justify-between gap-4"><a href={`/${lang}`}>{tr("legal.back")}</a><LangSwitch /></div>
      <h1>{tr("meta.legalTitle")}</h1>
      <p>{tr("legal.intro", { domain: site.domain })} {tr("legal.courtesy")}</p>

      <h2>{tr("legal.publisher")}</h2>
      {editor.nonProfessional && !editor.name ? <p>{site.ranking ? tr("legal.personal", site.controller) : tr("legal.anonymous")}</p> : (
        <dl className="kv">
          {line(tr("legal.name"), editor.name)}{line(tr("legal.address"), editor.address)}{line(tr("legal.phone"), editor.phone)}
          {!editor.nonProfessional && line(tr("legal.registration"), editor.registration)}
          {!editor.nonProfessional && line(tr("legal.director"), editor.publicationDirector)}
        </dl>
      )}
      {editor.email && <dl className="kv">{line(tr("legal.contact"), editor.email)}</dl>}

      <h2>{tr("legal.host")}</h2>
      <dl className="kv">{line(tr("legal.name"), host.name)}{line(tr("legal.address"), `${host.address}, ${tr("legal.usa")}`)}{line(tr("legal.phone"), host.phone)}</dl>

      <h2>{tr("legal.data")}</h2>
      <p>{tr(site.ranking ? "legal.data1Ranking" : "legal.data1")}</p>
      {site.videos.iframe && <p>{tr("legal.data2")}</p>}
      {site.portraits.startsWith("https://cdn.nba.com/") && <p>{tr("legal.data3")}</p>}
      {site.ranking && <><p>{tr("legal.ranking1")}</p><p>{tr("legal.ranking2")} <a href="/jeux/classement.html">{tr("jobs.ranking")}</a></p><p>{tr("legal.controller", site.controller)}</p></>}

      <h2>{tr("legal.brands")}</h2>
      <p>{tr("legal.brands1")}</p>
    </main>
  );
}
