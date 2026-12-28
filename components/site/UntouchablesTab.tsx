"use client";
import { Search } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { bare } from "@/lib/format";
import type { I18n } from "@/lib/i18n";
import { span } from "@/lib/stats";
import type { Untouchable } from "@/lib/types";
import { useDash } from "./context";
import { useI18n } from "./i18n";
import { Portrait, Segmented, Select, Title } from "./ui";

const POS = ["PG", "SG", "SF", "PF", "C"];
const badge = (u: Untouchable, tr: I18n["tr"]) => (u.statut === "S" ? ["border-teal text-ink", tr("unt.survivor", { games: tr("common.games", { n: u.matchs }) })] : u.statut === "J" ? ["border-dim text-mut", tr("unt.notMet")] : u.m26 ? ["border-teal text-ink", tr("unt.met", { games: tr("common.games", { n: u.m26 }) })] : ["border-dim text-mut", tr("unt.unsure")]);

export function UntouchablesTab() {
  const { tr, rich, num, longDay, pos: posOf } = useI18n(), { d } = useDash(), [st, setSt] = useState(""), [q, setQ] = useState(""), [pos, setPos] = useState(""), [team, setTeam] = useState(""), [sort, setSort] = useState("m"), [limit, setLimit] = useState(25), dq = useDeferredValue(q);
  const alive = d.untouchables.filter((u) => u.statut === "S").length, blocked = d.victims.filter((v) => v.total).length;
  const list = useMemo(() => {
    const az = (a: Untouchable, b: Untouchable) => a.nom.localeCompare(b.nom, "fr");
    const by: Record<string, (a: Untouchable, b: Untouchable) => number> = { m: (a, b) => b.minutes - a.minutes || az(a, b), t: (a, b) => b.tirs - a.tirs || b.minutes - a.minutes || az(a, b), r: (a, b) => b.raquette - a.raquette || az(a, b), a: az };
    return d.untouchables.filter((u) => (!st || u.statut === st) && (!pos || u.poste === pos) && (!team || (u.equipe || "-") === team) && (!dq.trim() || bare(u.nom).includes(bare(dq.trim())))).sort(by[sort]);
  }, [d, st, pos, team, sort, dq]);
  const teams = useMemo(() => [...new Set(d.untouchables.map((u) => u.equipe).filter(Boolean) as string[])].map((t): [string, string] => [t, d.teams[t]]).sort((a, b) => a[1].localeCompare(b[1])), [d]);
  const reset = <T,>(f: (v: T) => void) => (v: T) => { f(v); setLimit(25); };
  return (
    <div className="grid gap-5">
      <Title sub={tr("unt.sub", { all: alive + blocked, n: blocked })}>{rich("unt.title", { n: alive }, { n: (t) => <span className="text-teal">{t}</span> })}</Title>
      <div className="flex h-3 gap-0.5" role="img" aria-label={tr("unt.barAria", { a: alive, b: blocked })}><i className="rounded bg-teal" style={{ flex: alive }} /><i className="rounded bg-dim" style={{ flex: blocked }} /></div>
      <Segmented label={tr("unt.status")} value={st} onChange={reset(setSt)} options={[["", tr("common.all")], ["S", tr("unt.survivors")], ["J", tr("unt.never")], ["A", tr("unt.since")]]} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <label className="relative max-lg:col-span-2"><Search size={18} aria-hidden="true" className="absolute top-3.5 left-3.5 text-mut" /><input type="search" className="field pl-11" placeholder={tr("common.player")} aria-label={tr("unt.search")} value={q} onChange={(e) => reset(setQ)(e.target.value)} /></label>
        <Select label={tr("common.position")} value={pos} onChange={reset(setPos)} options={[["", tr("unt.allPositions")], ...POS.map((p): [string, string] => [p, posOf(p)])]} />
        <Select label={tr("unt.team")} value={team} onChange={reset(setTeam)} options={[["", tr("unt.allTeams")], ...teams, ["-", tr("unt.noTeam")]]} />
        <div className="max-lg:col-span-2"><Select label={tr("unt.sort")} value={sort} onChange={setSort} options={[["m", tr("unt.sortM")], ["t", tr("unt.sortT")], ["r", tr("unt.sortR")], ["a", tr("unt.sortA")]]} /></div>
      </div>
      <div className="card px-3 pt-4 pb-1 sm:px-5">
        <p className="note" aria-live="polite">{list.length ? tr("common.players", { n: list.length }) : tr("unt.none")}</p>
        {list.length > 0 && (
          <table className="mt-2 w-full text-[15px]"><thead className="text-[13px] text-mut"><tr><th className="py-2 text-left font-medium">{tr("common.player")}</th>{(["colGames", "colMin", "colShots", "colPaint"] as const).map((h, i) => <th key={h} className={`py-2 pl-2 text-right font-medium ${i ? "" : "max-[359px]:hidden"}`}>{tr(`unt.${h}`)}</th>)}</tr></thead>
            <tbody>{list.slice(0, limit).map((u) => { const [c, l] = badge(u, tr); return (
              <tr key={u.nom} className="border-t border-line transition-colors duration-200 hover:bg-line/40"><td className="py-2.5"><span className="flex items-center gap-3"><span className="max-[419px]:hidden"><Portrait name={u.nom} size={44} /></span><span className="min-w-0"><span className="font-medium">{u.nom}</span><span className="block text-[13px] text-mut">{posOf(u.poste)} · {u.equipe || tr("unt.noTeamLow")}</span><span className={`mt-1 inline-block rounded border px-1.5 text-xs leading-5 whitespace-nowrap ${c}`}>{l}</span></span></span></td>
                {[u.matchs, Math.round(u.minutes), u.tirs, u.raquette].map((n, i) => <td key={i} className={`num pl-2 text-right ${i ? "" : "max-[359px]:hidden"}`}>{u.statut === "S" ? num(n) : "–"}</td>)}</tr>); })}</tbody></table>
        )}
      </div>
      {list.length > limit && <button className="btn w-full" onClick={() => setLimit(limit + 50)}>{tr("players.more", { n: Math.min(50, list.length - limit) })}</button>}
      <p className="note">{tr("unt.note", { span: tr("common.span", span(d)), date: longDay(d.meta.victimesAu) })}</p>
    </div>
  );
}
