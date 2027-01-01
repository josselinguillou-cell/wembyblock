"use client";
import { Crosshair, Hand, Search } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { bare } from "@/lib/format";
import { playoffBlocks } from "@/lib/playoffs";
import { upcoming } from "@/lib/stats";
import type { ScheduleRow } from "@/lib/types";
import { CATEGORIES, type Category, type Faced, faced } from "@/lib/untouchables";
import { useDash } from "./context";
import { useI18n } from "./i18n";
import { Portrait, Select, Title } from "./ui";

const POS = ["PG", "SG", "SF", "PF", "C"], PAGE = 24;
const BADGE: Record<Category, string> = { survivors: "border-teal/60 bg-teal/10 text-ink", elite: "border-gold bg-gold/15 text-gold", noShot: "border-dim text-mut", notMet: "border-dim text-mut" };
const az = (a: Faced, b: Faced) => a.nom.localeCompare(b.nom, "fr");
const SORTS: Record<string, (a: Faced, b: Faced) => number> = { m: (a, b) => b.min - a.min || az(a, b), t: (a, b) => b.shots - a.shots || b.min - a.min || az(a, b), g: (a, b) => b.games - a.games || b.min - a.min || az(a, b), a: az };

function Card({ u, next }: { u: Faced; next?: ScheduleRow }) {
  const { tr, local, num, pos: posOf } = useI18n(), { d } = useDash(), c = u.cats.includes("elite") ? "elite" : u.cats[0], about = u.approx ? "≈ " : "", po = playoffBlocks(u.nom);
  return (
    <li className={`card flex flex-col overflow-hidden ${c === "elite" ? "border-gold/60!" : ""}`}>
      <div className="flex items-center gap-4 p-4">
        <Portrait name={u.nom} size={80} cut />
        <div className="min-w-0"><h3 className="text-xl font-medium">{u.nom}</h3><p className="mt-1 text-sm text-mut">{posOf(u.poste)} · {u.equipe ? d.teams[u.equipe] : tr("unt.noTeamLow")}</p><span className={`mt-2 inline-block rounded border px-2 text-xs leading-5 font-medium ${BADGE[c]}`}>{tr(`unt.${c}Badge`)}</span></div>
      </div>
      <dl className="mt-auto grid grid-cols-3 border-t border-line">
        {([["min", u.min ? about + num(Math.round(u.min)) : 0], ["games", num(u.games)], ["shots", u.shots ? about + num(u.shots) : 0]] as const).map(([k, v]) => <div key={k} className="flex flex-col-reverse justify-end border-line px-2 py-3 text-center not-first:border-l"><dt className="text-xs leading-snug text-mut">{tr(`unt.${k}`)}</dt><dd className="num text-xl font-medium">{v}</dd></div>)}
      </dl>
      {po > 0 && <p className="flex items-center gap-2 border-t border-rose/40 bg-rose/10 px-4 py-2 text-[13px]"><Hand size={15} aria-hidden="true" className="shrink-0 text-rose" /><span>{tr("unt.playoffs")}<span className="text-mut"> · {tr("common.blocks", { n: po })}</span></span></p>}
      {next && <p className="flex items-center gap-2 border-t border-orange/30 bg-orange/10 px-4 py-2 text-[13px]"><Crosshair size={15} aria-hidden="true" className="shrink-0 text-orange" /><span>{tr("unt.nextTarget")}<span className="text-mut"> · {local(next[0], { weekday: "short", day: "numeric", month: "short" })}</span></span></p>}
    </li>
  );
}

export function UntouchablesTab() {
  const { tr, rich, longDay, num, pos: posOf } = useI18n(), { d, api } = useDash(), [cat, setCat] = useState<Category>("survivors"), [q, setQ] = useState(""), [pos, setPos] = useState(""), [team, setTeam] = useState(""), [sort, setSort] = useState("m"), [limit, setLimit] = useState(PAGE), dq = useDeferredValue(q);
  const all = useMemo(() => d.untouchables.map(faced), [d]), alive = all.filter((u) => u.cats.includes("survivors")).length, met = all.filter((u) => u.min > 0).length, brief = all.filter((u) => u.min > 0 && u.min < 1).length, blocked = d.victims.filter((v) => v.total).length, spared = all.some((u) => playoffBlocks(u.nom));
  const next = useMemo(() => upcoming(d.schedule, api ? ([api.date, api.opponent, api.home ? 1 : 0, api.venue] as ScheduleRow) : null)[0], [d, api]);
  // Recherche, poste et équipe s'appliquent aux quatre catégories : les compteurs suivent.
  const pool = useMemo(() => all.filter((u) => (!pos || u.poste === pos) && (!team || (u.equipe || "-") === team) && (!dq.trim() || bare(u.nom).includes(bare(dq.trim())))), [all, pos, team, dq]);
  const list = useMemo(() => pool.filter((u) => u.cats.includes(cat)).sort(SORTS[cat === "notMet" ? "a" : sort]), [pool, cat, sort]);
  const teams = useMemo(() => [...new Set(d.untouchables.map((u) => u.equipe).filter(Boolean) as string[])].map((t): [string, string] => [t, d.teams[t]]).sort((a, b) => a[1].localeCompare(b[1])), [d]);
  const reset = <T,>(f: (v: T) => void) => (v: T) => { f(v); setLimit(PAGE); };
  return (
    <div className="grid gap-5">
      <Title sub={tr("unt.sub", { all: met + blocked, n: blocked })}>{rich("unt.title", { n: alive }, { n: (t) => <span className="text-accent">{t}</span> })}</Title>
      <div role="group" aria-label={tr("unt.categories")} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {CATEGORIES.map((c) => { const on = c === cat, gold = c === "elite"; return (
          <button key={c} aria-pressed={on} onClick={() => reset(setCat)(c)} className={`card flex flex-col p-4 text-left transition-colors duration-200 ${on ? (gold ? "border-gold! bg-gold/10!" : "border-accent! bg-accent/10!") : "hover:bg-line/40"}`}>
            <span className={`big text-4xl sm:text-5xl ${gold ? "text-gold" : on ? "text-accent" : ""}`}>{num(pool.filter((u) => u.cats.includes(c)).length)}</span>
            <span className="mt-2 text-[15px] leading-snug font-medium">{tr(`unt.${c}`)}</span><span className="mt-1 text-[13px] leading-snug text-mut">{tr(`unt.${c}Rule`)}</span>
          </button>); })}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <label className="relative max-lg:col-span-2"><Search size={18} aria-hidden="true" className="absolute top-3.5 left-3.5 text-mut" /><input type="search" className="field pl-11" placeholder={tr("common.player")} aria-label={tr("unt.search")} value={q} onChange={(e) => reset(setQ)(e.target.value)} /></label>
        <Select label={tr("common.position")} value={pos} onChange={reset(setPos)} options={[["", tr("unt.allPositions")], ...POS.map((p): [string, string] => [p, posOf(p)])]} />
        <Select label={tr("unt.team")} value={team} onChange={reset(setTeam)} options={[["", tr("unt.allTeams")], ...teams, ["-", tr("unt.noTeam")]]} />
        {cat !== "notMet" && <div className="max-lg:col-span-2"><Select label={tr("unt.sort")} value={sort} onChange={reset(setSort)} options={[["m", tr("unt.sortM")], ["t", tr("unt.sortT")], ["g", tr("unt.sortG")], ["a", tr("unt.sortA")]]} /></div>}
      </div>
      <p className="note" aria-live="polite">{list.length ? tr("common.players", { n: list.length }) : tr("unt.none")}</p>
      {list.length > 0 && <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.slice(0, limit).map((u) => <Card key={u.nom} u={u} next={next && u.equipe === next[1] ? next : undefined} />)}</ul>}
      {list.length > limit && <button className="btn w-full" onClick={() => setLimit(limit + 2 * PAGE)}>{tr("players.more", { n: Math.min(2 * PAGE, list.length - limit) })}</button>}
      <p className="note">{tr("unt.note", { date: longDay(d.meta.presencesAu) })} {brief > 0 && tr("unt.brief", { n: brief })} {all.some((u) => u.approx) && tr("unt.approx")} {spared && tr("unt.playoffsNote")}</p>
    </div>
  );
}
