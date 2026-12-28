"use client";
import { ChevronRight, Search } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { bare, day, fr, pl, POS, sn, surname } from "@/lib/format";
import { clipsOf, duels, duelsUntil, ranking } from "@/lib/stats";
import { useDash } from "./context";
import { Bar, Portrait, SeasonPicker, Segmented, ShareButton, Title } from "./ui";

export function PlayersTab() {
  const { d } = useDash(), [view, setView] = useState<"tous" | "duels">("tous");
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Title sub={view === "tous" ? `Victimes à jour au ${day(d.meta.victimesAu)}.` : undefined}>{view === "tous" ? `${d.victims.filter((v) => v.total).length} joueurs contrés` : "Duels de géants"}</Title>
        <Segmented label="Vue" value={view} onChange={setView} options={[["tous", "Tous les joueurs"], ["duels", "Duels de géants"]]} />
      </div>
      {view === "tous" ? <All /> : <Duels />}
    </div>
  );
}

function All() {
  const { d, season, open } = useDash(), [q, setQ] = useState(""), [pos, setPos] = useState(""), [limit, setLimit] = useState(20), dq = useDeferredValue(q);
  const all = useMemo(() => ranking(d, season), [d, season]);
  const list = useMemo(() => all.filter((x) => (!pos || x.v.poste === pos) && (!dq.trim() || bare(`${x.v.nom} ${x.v.equipe} ${d.teams[x.v.equipe]}`).includes(bare(dq.trim())))), [all, pos, dq, d]);
  const podium = !dq.trim() && !pos ? list.slice(0, 3) : [], rest = list.slice(podium.length, limit), go = (id: number) => open(clipsOf(d, id, season), 0, id);
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-56 flex-1"><Search size={18} aria-hidden="true" className="absolute top-3.5 left-3.5 text-mut" /><input type="search" className="field pl-11" placeholder="Joueur ou équipe" aria-label="Rechercher un joueur ou une équipe" autoComplete="off" value={q} onChange={(e) => { setQ(e.target.value); setLimit(20); }} /></label>
        <Segmented label="Poste" value={pos} onChange={setPos} options={[["", "Tous"], ["G", "Arrières"], ["F", "Ailiers"], ["C", "Pivots"]]} />
        <SeasonPicker />
      </div>
      {podium.length > 0 && (
        <ol className="grid gap-4 md:grid-cols-3">
          {podium.map((x) => (
            <li key={x.v.id} className="card holo p-5 transition-colors duration-200 hover:border-dim" onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--hx", `${((e.clientX - b.left) / b.width) * 100}%`); }}>
              <div className="flex items-center gap-4"><Portrait name={x.v.nom} size={64} /><div className="min-w-0"><h3 className="truncate text-2xl font-medium">{x.v.nom}</h3><p className="text-sm text-mut">{POS[x.v.poste]} · {x.v.equipe}</p></div><span className="num ml-auto self-start text-sm text-mut">{x.rank}</span></div>
              <p className="mt-4 flex items-baseline gap-3"><span className="big text-7xl">{x.n}</span><span className="text-mut">{x.n > 1 ? "contres subis" : "contre subi"}</span></p>
              <div className="mt-5 flex flex-wrap gap-2"><button className="btn" onClick={() => go(x.v.id)}>Voir le détail</button><ShareButton card={() => ({ type: "player", d, id: x.v.id })} /></div>
            </li>
          ))}
        </ol>
      )}
      <p className="note" aria-live="polite">{list.length ? `${pl(list.length, "joueur")}, ${pl(list.reduce((a, x) => a + x.n, 0), "contre")}` : "Aucun joueur ne correspond. Essayez un autre nom ou retirez un filtre."}</p>
      {rest.length > 0 && (
        <ul className="card divide-y divide-line">
          {rest.map((x) => (
            <li key={x.v.id} className="flex items-center pr-1 transition-colors duration-200 hover:bg-line/40">
              <button className="grid min-w-0 flex-1 grid-cols-[2.2rem_auto_minmax(0,1fr)_auto] items-center gap-3 py-2.5 pl-3 text-left sm:grid-cols-[2.5rem_auto_minmax(0,1fr)_minmax(0,1fr)_auto_auto]" onClick={() => go(x.v.id)} data-tip={`${x.v.nom}\n${d.seasons.filter((s) => x.r.bySeason[s.annee]).map((s) => `${sn(s.annee)} : ${x.r.bySeason[s.annee]}`).join("\n")}`}>
                <span className="num text-right text-sm text-mut">{x.rank}</span><Portrait name={x.v.nom} size={38} />
                <span className="min-w-0"><span className="block truncate text-[15px] font-medium">{x.v.nom}</span><span className="block text-[13px] text-mut">{POS[x.v.poste]} · {x.v.equipe}</span></span>
                <Bar pct={(x.n / all[0].n) * 100} className="max-sm:hidden" /><span className="num w-8 text-right text-lg font-medium">{x.n}</span><ChevronRight size={18} aria-hidden="true" className="text-mut max-sm:hidden" />
              </button>
              <ShareButton compact={x.v.nom} card={() => ({ type: "player", d, id: x.v.id })} />
            </li>
          ))}
        </ul>
      )}
      {list.length > limit && <button className="btn w-full" onClick={() => setLimit(limit + 40)}>Afficher {Math.min(40, list.length - limit)} joueurs de plus</button>}
    </>
  );
}

function Duels() {
  const { d, open } = useDash(), until = duelsUntil(d);
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        {duels(d).map((u, i) => (
          <article key={u.nom} className={`card p-5 ${i < 3 ? "lg:col-span-2" : "lg:col-span-3"}`}>
            <div className="flex items-center gap-3"><Portrait name={u.nom} size={44} /><h3 className="text-2xl font-medium">{u.nom}</h3></div>
            <div className="mt-4 flex justify-between"><span className="big text-6xl text-teal">{u.given}</span><span className="big text-6xl text-orange">{u.taken}</span></div>
            <div className="my-3 flex h-3 gap-0.5" role="img" aria-label={`${u.given} contres de Wembanyama, ${u.taken} de ${u.nom}`}>{u.given > 0 && <i className="rounded bg-teal" style={{ flex: u.given }} />}{u.taken > 0 && <i className="rounded bg-orange" style={{ flex: u.taken }} />}</div>
            <div className="flex justify-between gap-3 text-[13px] text-mut"><span>Wemby sur {surname(u.nom)}</span><span className="text-right">{surname(u.nom)} sur Wemby</span></div>
            <table className="mt-4 w-full text-sm"><thead className="text-[13px] text-mut"><tr><th className="pb-1.5 text-left font-medium">Par match</th><th className="pb-1.5 text-right font-medium">Wemby</th><th className="pb-1.5 text-right font-medium">{surname(u.nom)}</th></tr></thead><tbody>{["Points", "Rebonds", "Contres"].map((l, k) => <tr key={l} className="border-t border-line"><td className="py-2 text-mut">{l}</td><td className="num text-right">{fr(u.avg[k][0], 1)}</td><td className="num text-right">{fr(u.avg[k][1], 1)}</td></tr>)}</tbody></table>
            <p className="border-t border-line pt-2 text-sm text-mut">Spurs : {pl(u.wins, "victoire")} en {pl(u.games, "match")}</p>
            <div className="mt-4 flex flex-wrap gap-2">{u.clips.length > 0 && <button className="btn" onClick={() => open(u.clips, 0, u.id)}>Voir ses contres subis</button>}<ShareButton card={() => ({ type: "duel", d, duel: u, until })} /></div>
          </article>
        ))}
      </div>
      <p className="note">Saison régulière. Matchs joués par les deux et contres du rival sur Wembanyama : de 2023-24 à {sn(until)}. Contres de Wembanyama sur le rival : jusqu’au {day(d.meta.victimesAu)}.</p>
    </>
  );
}
