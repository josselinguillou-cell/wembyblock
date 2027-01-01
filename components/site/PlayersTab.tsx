"use client";
import { ChevronRight, Search } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { bare, sn, surname } from "@/lib/format";
import { clipsOf, duels, duelsUntil, ranking } from "@/lib/stats";
import { useDash } from "./context";
import { useI18n } from "./i18n";
import { Action, Bar, Portrait, SeasonPicker, Segmented, ShareButton, Tilt, Title } from "./ui";
import { UntouchablesTab } from "./UntouchablesTab";

type View = "all" | "duels" | "untouchables";

/** Joueurs contrés, duels et intouchables : trois vues d'une même page */
export function PlayersPage() {
  const { tr } = useI18n(), [view, setView] = useState<View>("all");
  useEffect(() => { const h = location.hash.slice(1); if (h === "duels" || h === "untouchables") setView(h); }, []);
  const show = (v: View) => { setView(v); history.replaceState(null, "", v === "all" ? location.pathname : `#${v}`); };
  return (
    <div className="grid gap-6">
      <Segmented label={tr("common.view")} value={view} onChange={show} options={[["all", tr("players.everyone")], ["duels", tr("players.duels")], ["untouchables", tr("players.untouchables")]]} />
      {view === "untouchables" ? <UntouchablesTab /> : <PlayersTab view={view} />}
    </div>
  );
}

function PlayersTab({ view }: { view: "all" | "duels" }) {
  const { tr, day } = useI18n(), { d } = useDash();
  return (
    <div className="grid gap-5">
      <Title sub={view === "all" ? tr("players.asOf", { date: day(d.meta.victimesAu) }) : undefined}>{view === "all" ? tr("players.title", { n: d.victims.filter((v) => v.total).length }) : tr("players.duels")}</Title>
      {view === "all" ? <All /> : <Duels />}
    </div>
  );
}

function All() {
  const { lang, tr, pos: posOf } = useI18n(), { d, season, open } = useDash(), [q, setQ] = useState(""), [pos, setPos] = useState(""), [limit, setLimit] = useState(20), dq = useDeferredValue(q);
  const all = useMemo(() => ranking(d, season), [d, season]);
  const list = useMemo(() => all.filter((x) => (!pos || x.v.poste === pos) && (!dq.trim() || bare(`${x.v.nom} ${x.v.equipe ? `${x.v.equipe} ${d.teams[x.v.equipe]}` : ""}`).includes(bare(dq.trim())))), [all, pos, dq, d]);
  const podium = !dq.trim() && !pos ? list.slice(0, 3) : [], rest = list.slice(podium.length, limit), go = (id: number) => open(clipsOf(d, id, season), 0, id);
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-56 flex-1"><Search size={18} aria-hidden="true" className="absolute top-3.5 left-3.5 text-mut" /><input type="search" className="field pl-11" placeholder={tr("players.search")} aria-label={tr("players.searchAria")} autoComplete="off" value={q} onChange={(e) => { setQ(e.target.value); setLimit(20); }} /></label>
        <Segmented label={tr("common.position")} value={pos} onChange={setPos} options={[["", tr("common.all")], ["G", tr("players.guards")], ["F", tr("players.forwards")], ["C", tr("players.centers")]]} />
        <SeasonPicker />
      </div>
      {podium.length > 0 && (
        <ol className="fiesta grid gap-4 md:grid-cols-3">
          {podium.map((x) => (
            <li key={x.v.id}><Tilt className="coiffe h-full p-5">
              <div className="flex items-center gap-4"><Portrait name={x.v.nom} size={92} cut /><div className="min-w-0"><h3 className="truncate text-2xl font-medium">{x.v.nom}</h3><p className="text-sm text-mut">{posOf(x.v.poste)} · {x.v.equipe ?? tr("unt.noTeamLow")}</p></div><span className="num ml-auto self-start text-sm text-mut">{x.rank}</span></div>
              <p className="mt-4 flex items-baseline gap-3"><span className="big text-7xl text-accent">{x.n}</span><span className="text-mut">{tr("players.suffered", { n: x.n })}</span></p>
              <div className="mt-5 flex flex-wrap gap-2"><Action className="btn-on" onClick={() => go(x.v.id)}>{tr("players.detail")}</Action><ShareButton card={() => ({ type: "player", d, id: x.v.id })} /></div>
            </Tilt>            </li>
          ))}
        </ol>
      )}
      <p className="note" aria-live="polite">{list.length ? `${tr("common.players", { n: list.length })}, ${tr("common.blocks", { n: list.reduce((a, x) => a + x.n, 0) })}` : tr("players.none")}</p>
      {rest.length > 0 && (
        <ul className="card divide-y divide-line">
          {rest.map((x) => (
            <li key={x.v.id} className="flex items-center pr-1 transition-colors duration-200 hover:bg-line/40">
              <button className="grid min-w-0 flex-1 grid-cols-[2.2rem_auto_minmax(0,1fr)_auto] items-center gap-3 py-2.5 pl-3 text-left sm:grid-cols-[2.5rem_auto_minmax(0,1fr)_minmax(0,1fr)_auto_auto]" onClick={() => go(x.v.id)} data-tip={`${x.v.nom}\n${d.seasons.filter((s) => x.r.bySeason[s.annee]).map((s) => `${sn(s.annee)}${lang === "fr" ? " :" : ":"} ${x.r.bySeason[s.annee]}`).join("\n")}`}>
                <span className="num text-right text-sm text-mut">{x.rank}</span><Portrait name={x.v.nom} size={42} />
                <span className="min-w-0"><span className="block truncate text-[15px] font-medium">{x.v.nom}</span><span className="block text-[13px] text-mut">{posOf(x.v.poste)} · {x.v.equipe ?? tr("unt.noTeamLow")}</span></span>
                <Bar pct={(x.n / all[0].n) * 100} className="max-sm:hidden" /><span className="num w-8 text-right text-lg font-medium">{x.n}</span><ChevronRight size={18} aria-hidden="true" className="text-mut max-sm:hidden" />
              </button>
              <ShareButton compact={x.v.nom} card={() => ({ type: "player", d, id: x.v.id })} />
            </li>
          ))}
        </ul>
      )}
      {list.length > limit && <button className="btn w-full" onClick={() => setLimit(limit + 40)}>{tr("players.more", { n: Math.min(40, list.length - limit) })}</button>}
    </>
  );
}

function Duels() {
  const { tr, num, day } = useI18n(), { d, open } = useDash(), until = duelsUntil(d);
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        {duels(d).map((u, i) => (
          <article key={u.nom} className={i < 3 ? "lg:col-span-2" : "lg:col-span-3"}><Tilt className="h-full p-5" max={5}>
            <div className="flex items-center gap-3"><Portrait name={u.nom} size={60} /><h3 className="text-2xl font-medium">{u.nom}</h3></div>
            <div className="mt-4 flex justify-between"><span className="big text-6xl text-teal">{u.given}</span><span className="big text-6xl text-orange">{u.taken}</span></div>
            <div className="my-3 flex h-3 gap-0.5" role="img" aria-label={tr("players.duelAria", { a: u.given, b: u.taken, name: u.nom })}>{u.given > 0 && <i className="rounded bg-teal" style={{ flex: u.given }} />}{u.taken > 0 && <i className="rounded bg-orange" style={{ flex: u.taken }} />}</div>
            <div className="flex justify-between gap-3 text-[13px] text-mut"><span>{tr("players.wembyOn", { name: surname(u.nom) })}</span><span className="text-right">{tr("players.onWemby", { name: surname(u.nom) })}</span></div>
            <table className="mt-4 w-full text-sm"><thead className="text-[13px] text-mut"><tr><th className="pb-1.5 text-left font-medium">{tr("common.perGame")}</th><th className="pb-1.5 text-right font-medium">Wemby</th><th className="pb-1.5 text-right font-medium">{surname(u.nom)}</th></tr></thead><tbody>{(["points", "rebounds", "blocksLabel"] as const).map((l, k) => <tr key={l} className="border-t border-line"><td className="py-2 text-mut">{tr(`common.${l}`)}</td><td className="num text-right">{num(u.avg[k][0], 1)}</td><td className="num text-right">{num(u.avg[k][1], 1)}</td></tr>)}</tbody></table>
            <p className="border-t border-line pt-2 text-sm text-mut">{tr("players.spurs", { wins: tr("common.wins", { n: u.wins }), games: tr("common.games", { n: u.games }) })}</p>
            <div className="mt-4 flex flex-wrap gap-2">{u.clips.length > 0 && <button className="btn" onClick={() => open(u.clips, 0, u.id)}>{tr("players.seeBlocks")}</button>}<ShareButton card={() => ({ type: "duel", d, duel: u, until })} /></div>
          </Tilt></article>
        ))}
      </div>
      <p className="note">{tr("players.duelNote", { s: sn(until), date: day(d.meta.victimesAu) })}</p>
    </>
  );
}
