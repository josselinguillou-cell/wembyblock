"use client";
import { Search } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { bare, fr, longDay, pl, POSF } from "@/lib/format";
import { span } from "@/lib/stats";
import type { Untouchable } from "@/lib/types";
import { useDash } from "./context";
import { Segmented, Select, Title } from "./ui";

const badge = (u: Untouchable) => (u.statut === "S" ? ["border-teal text-ink", `Survivant, ${pl(u.matchs, "match")}`] : u.statut === "J" ? ["border-dim text-mut", "Pas encore croisé"] : u.m26 ? ["border-teal text-ink", `Croisé, ${pl(u.m26, "match")}`] : ["border-dim text-mut", "2026-27 à confirmer"]);

export function UntouchablesTab() {
  const { d } = useDash(), [st, setSt] = useState(""), [q, setQ] = useState(""), [pos, setPos] = useState(""), [team, setTeam] = useState(""), [sort, setSort] = useState("m"), [limit, setLimit] = useState(25), dq = useDeferredValue(q);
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
      <Title sub={`Sur au moins ${fr(alive + blocked)} joueurs affrontés en carrière, ${blocked} se sont fait contrer.`}><span className="text-teal">{alive}</span> tiennent toujours</Title>
      <div className="flex h-3 gap-0.5" role="img" aria-label={`${alive} survivants, ${blocked} contrés`}><i className="rounded bg-teal" style={{ flex: alive }} /><i className="rounded bg-dim" style={{ flex: blocked }} /></div>
      <Segmented label="Statut" value={st} onChange={reset(setSt)} options={[["", "Tous"], ["S", "Survivants"], ["J", "Jamais croisés"], ["A", "Depuis 2026-27"]]} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <label className="relative max-lg:col-span-2"><Search size={18} aria-hidden="true" className="absolute top-3.5 left-3.5 text-mut" /><input type="search" className="field pl-11" placeholder="Joueur" aria-label="Rechercher un joueur" value={q} onChange={(e) => reset(setQ)(e.target.value)} /></label>
        <Select label="Poste" value={pos} onChange={reset(setPos)} options={[["", "Tous les postes"], ...Object.entries(POSF)]} />
        <Select label="Équipe" value={team} onChange={reset(setTeam)} options={[["", "Toutes les équipes"], ...teams, ["-", "Sans équipe relevée"]]} />
        <div className="max-lg:col-span-2"><Select label="Trier par" value={sort} onChange={setSort} options={[["m", "Tri : minutes face à Wemby"], ["t", "Tri : tirs tentés face à lui"], ["r", "Tri : tirs dans la raquette"], ["a", "Tri : ordre alphabétique"]]} /></div>
      </div>
      <div className="card px-3 pt-4 pb-1 sm:px-5">
        <p className="note" aria-live="polite">{list.length ? pl(list.length, "joueur") : "Aucun joueur ne correspond. Retirez un filtre."}</p>
        {list.length > 0 && (
          <table className="mt-2 w-full text-[15px]"><thead className="text-[13px] text-mut"><tr><th className="py-2 text-left font-medium">Joueur</th>{["Matchs", "Min.", "Tirs", "Raquette"].map((h, i) => <th key={h} className={`py-2 pl-2 text-right font-medium ${i ? "" : "max-[359px]:hidden"}`}>{h}</th>)}</tr></thead>
            <tbody>{list.slice(0, limit).map((u) => { const [c, l] = badge(u); return (
              <tr key={u.nom} className="border-t border-line transition-colors duration-200 hover:bg-line/40"><td className="py-2.5"><span className="font-medium">{u.nom}</span><span className="block text-[13px] text-mut">{POSF[u.poste] ?? u.poste} · {u.equipe || "sans équipe relevée"}</span><span className={`mt-1 inline-block rounded border px-1.5 text-xs leading-5 whitespace-nowrap ${c}`}>{l}</span></td>
                {[u.matchs, Math.round(u.minutes), u.tirs, u.raquette].map((n, i) => <td key={i} className={`num pl-2 text-right ${i ? "" : "max-[359px]:hidden"}`}>{u.statut === "S" ? fr(n) : "–"}</td>)}</tr>); })}</tbody></table>
        )}
      </div>
      {list.length > limit && <button className="btn w-full" onClick={() => setLimit(limit + 50)}>Afficher {Math.min(50, list.length - limit)} joueurs de plus</button>}
      <p className="note">Matchs, minutes communes sur le terrain et tirs tentés pendant que Wembanyama défend : saison régulière, {span(d)}. L’absence de contre est vérifiée jusqu’au {longDay(d.meta.victimesAu)}. Certains contrats à double volet peuvent manquer.</p>
    </div>
  );
}
