"use client";
import { type ReactNode, useEffect, useState } from "react";
import { CourtTab } from "./CourtTab";
import { GamesTab } from "./GamesTab";
import { useI18n } from "./i18n";
import { Live } from "./Live";

const VIEWS = ["contres", "highlights"] as const;
type View = (typeof VIEWS)[number];

/** Deux onglets : les contres, puis les résumés de match (#highlights). `facts` : résumé des contres écrit dans le HTML. */
export function ReplayPage({ facts }: { facts: ReactNode }) {
  const { tr } = useI18n(), [view, setView] = useState<View>("contres");
  useEffect(() => {
    const read = () => setView(location.hash === "#highlights" ? "highlights" : "contres");
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);
  const show = (v: View) => { setView(v); history.replaceState(null, "", v === "contres" ? location.pathname : `#${v}`); };
  return (
    <>
      <div role="group" aria-label={tr("replay.label")} className="mb-6 flex gap-7 border-b border-line">
        {VIEWS.map((v) => <button key={v} aria-pressed={v === view} onClick={() => show(v)} className={`-mb-px min-h-12 border-b-[3px] pb-2 font-disp text-2xl font-semibold uppercase transition-colors duration-200 sm:text-3xl ${v === view ? "border-accent text-ink" : "border-transparent text-mut hover:text-ink"}`}>{tr(`replay.${v}`)}</button>)}
      </div>
      <Live page="replay">{view === "contres" ? <CourtTab /> : <GamesTab />}</Live>
      <div hidden={view !== "contres"}>{facts}</div>
    </>
  );
}
