"use client";
import { RotateCcw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { calculateBlockProbability } from "@/lib/calculateBlockProbability";
import { day, fr, key, POSF, sum } from "@/lib/format";
import { projectMinutes } from "@/lib/projectMinutes";
import { health, type Health, upcoming } from "@/lib/stats";
import type { ScheduleRow } from "@/lib/types";
import { useDash } from "./context";
import { HEALTH } from "./TicketBar";
import { Bar, Segmented, ShareButton, Title } from "./ui";

const PRESETS: [number, string][] = [[0, "Forfait"], [22, "Restriction"], [32, "Standard"], [38, "Gros match"]];
const STORE = "wemby-forfaits";
type Marks = Record<string, Record<string, boolean>>;

export function RadarTab() {
  const { d, api } = useDash();
  const games = useMemo(() => upcoming(d.schedule, api ? ([api.date, api.opponent, api.home ? 1 : 0, api.venue] as ScheduleRow) : null).slice(0, 4), [d, api]);
  const [pick, setPick] = useState(""), [w, setW] = useState(32), [foul, setFoul] = useState(false), [marks, setMarks] = useState<Marks>({});
  useEffect(() => { try { setMarks(JSON.parse(localStorage.getItem(STORE) ?? "{}") ?? {}); } catch { /* stockage indisponible */ } }, []);
  const g = games.find((x) => x[0] === pick) ?? games[0];

  /* Effectif, forfaits et minutes : indépendants du curseur */
  const roster = useMemo(() => {
    if (!g) return [];
    const safe = new Set(d.untouchables.map((u) => key(u.nom))), mine = marks[g[0]] ?? {};
    const l = d.leagueProfiles.filter((p) => p.team === g[1]).map((p) => {
      const auto = health(p.blessure, g[0]), mark = mine[p.id];
      return { p, auto, mark, state: (mark === true ? "out" : mark === false && auto === "out" ? "ok" : auto) as Health, never: !p.h2hBlocks && safe.has(key(p.name)) };
    });
    const m = projectMinutes(l.map(({ p, state }) => ({ ...p, absent: state === "out" })), d.teamGames[g[1]] ?? 1, d.model.minutes);
    return l.map((o) => ({ ...o, x: { ...o.p, projectedMinutes: m.get(o.p.id) ?? 0 } }))
      .map((o) => ({ ...o, base: o.x.projectedMinutes ? calculateBlockProbability(32, o.x, false, d.model).probability : o.state === "out" ? -2 : -1 }))
      .sort((a, b) => b.base - a.base);
  }, [d, g, marks]);
  if (!g) return <Title sub="Le calendrier doit être mis à jour.">Aucun match à venir</Title>;

  const rows = roster.map((o) => { const off = o.state === "out" || !o.x.projectedMinutes, r = calculateBlockProbability(w, o.x, foul, d.model); return { ...o, off, r, pct: off ? 0 : Math.round(r.probability) }; });
  const total = sum(rows.filter((r) => !r.off).map((r) => r.r.expectedBlocks)), three = 1 - Math.exp(-total) * (1 + total + (total * total) / 2);
  const me = health([d.wembanyama.statut, d.wembanyama.retour], g[0]), title = `Spurs ${g[2] ? "vs" : "@"} ${d.teams[g[1]]}`, changed = Object.keys(marks[g[0]] ?? {}).length;
  const store = (next: Marks) => { const live = new Set(d.schedule.map((s) => s[0]).concat(g[0])); for (const k of Object.keys(next)) if (!live.has(k) || !Object.keys(next[k]).length) delete next[k]; setMarks(next); try { localStorage.setItem(STORE, JSON.stringify(next)); } catch { /* stockage indisponible */ } };
  const mark = (id: string, auto: Health, out: boolean) => { const m = { ...marks[g[0]] }; if (out === (auto === "out")) delete m[id]; else m[id] = out; store({ ...marks, [g[0]]: m }); };
  const last = d.seasons.at(-1)!;
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Title sub={<><i className={`mr-2 inline-block size-2 rounded-full ${HEALTH[me][0]}`} />Wembanyama : {HEALTH[me][1].toLowerCase()}{me !== "ok" && `, ${d.wembanyama.motif}`}. {me === "out" ? "Les chiffres montrent ce que risquerait chaque joueur s’il était sur le terrain." : ""} Statuts relevés le {day(d.meta.releveBlessures, { day: "numeric", month: "long" })}.</>}>{title}</Title>
        <Segmented label="Match" value={g[0]} onChange={setPick} options={games.map((x) => [x[0], `${x[1]} ${new Date(x[0]).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit" })}`])} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-5">
          <div className="flex items-end justify-between gap-4"><label htmlFor="minutes" className="font-medium">Temps de jeu de Wembanyama</label><output htmlFor="minutes" className="big text-5xl whitespace-nowrap text-teal">{w} min</output></div>
          <input id="minutes" type="range" min="0" max="40" value={w} style={{ "--v": `${(w / 40) * 100}%` } as React.CSSProperties} aria-valuetext={`${w} minutes`} onChange={(e) => setW(+e.target.value)} />
          <div className="num flex justify-between text-[13px] text-mut"><span>0</span><span>moyenne : {fr(d.wembanyama.minutes, 1)}</span><span>40</span></div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{PRESETS.map(([m, l]) => <button key={m} aria-pressed={w === m} onClick={() => setW(m)} className={`btn flex-col gap-0 py-1.5 ${w === m ? "border-ink! bg-ink text-bg" : ""}`}>{l}<span className={`num text-xs font-normal ${w === m ? "" : "text-mut"}`}>{m} min</span></button>)}</div>
          <button role="switch" aria-checked={foul} onClick={() => setFoul(!foul)} className="mt-5 flex w-full items-center justify-between gap-4 border-t border-line pt-4 text-left">
            <span><span className="font-medium">Risque de fautes</span><span className="note block">Deux fautes rapides au 1er quart-temps : contres attendus × 0,82</span></span>
            <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${foul ? "bg-rose" : "bg-dim"}`}><i className={`absolute top-1 left-1 size-5 rounded-full bg-ink transition-transform duration-200 ${foul ? "translate-x-5" : ""}`} /></span>
          </button>
        </div>
        <div className="card flex flex-col justify-between gap-5 p-5" aria-live="polite">
          <div><span className="big text-7xl">{fr(total, 2)}</span><p className="font-medium">contres projetés sur le match</p><p className="note">Sa moyenne réelle cette saison : {fr(last.contres / last.matchs, 2)}</p></div>
          <div className="border-t border-line pt-4"><span className="big text-5xl">{fr(three * 100)} %</span><p className="font-medium">de chances d’en réussir au moins 3</p></div>
          <ShareButton card={() => ({ type: "sim", d, title, code: g[1], when: new Date(g[0]).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" }), minutes: w, foul, total, three, top: rows.filter((r) => !r.off).sort((a, b) => b.r.probability - a.r.probability).slice(0, 5).map((r) => ({ name: r.x.name, pct: r.r.probability })) })} />
        </div>
      </div>
      {changed > 0 && <p className="flex items-center gap-4 text-sm text-mut">{changed > 1 ? `${changed} statuts modifiés par vous` : "1 statut modifié par vous"}<button className="btn" onClick={() => store({ ...marks, [g[0]]: {} })}><RotateCcw size={16} aria-hidden="true" />Réinitialiser</button></p>}
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map(({ x, p, off, pct, r, state, auto, mark: m, never }) => {
          const hot = !off && pct > 60, diff = Math.round(x.projectedMinutes) - Math.round(p.projectedMinutes);
          return (
            <li key={x.id} className={`card p-4 transition-colors duration-200 ${hot ? "border-rose/60" : "hover:border-dim"}`} data-tip={`${x.name}\nTirs à moins de 3 m : ${fr(x.paintFGA_per36, 1)} pour 36 min${x.partEstimee ? " (estimé selon le poste)" : ""}\nTirs plus lointains : ${fr(x.otherFGA_per36, 1)} pour 36 min\nContres subis en carrière : ${x.h2hBlocks || "aucun"}\nTemps commun : ~${Math.round(r.overlapMinutes)} min`}>
              <div className={`flex items-start justify-between gap-3 ${off ? "opacity-45" : ""}`}><div className="min-w-0"><h3 className="truncate font-sans text-base font-semibold normal-case">{x.name}</h3><p className="text-[13px] text-mut">{POSF[x.pos] ?? x.pos}{off ? "" : <> · <span className="num">{Math.round(x.projectedMinutes)}</span> min{diff ? ` (${diff > 0 ? "+" : ""}${diff})` : ""}</>}</p></div><span className={`num text-3xl leading-none font-medium ${hot ? "alerte text-rose" : ""}`}>{off ? "–" : `${pct} %`}</span></div>
              <Bar pct={pct} color={hot ? "#EF426F" : pct >= 35 ? "#00B2A9" : "#7F8C99"} className={`my-3 ${hot ? "alerte" : ""}`} />
              <div className="flex min-h-8 items-center justify-between gap-2 text-[13px] text-mut"><span>{state === "out" ? (m ? "Forfait, coché par vous" : `Absent, ${p.blessure?.[2]}`) : !x.projectedMinutes ? "Aucune minute cette saison" : <><span className="num text-ink">{fr(r.expectedBlocks, 2)}</span> contre attendu{state === "q" ? `, incertain (${p.blessure?.[2]})` : never ? ", jamais contré" : ""}</>}</span>
                {p.projectedMinutes > 0 && <label className="flex min-h-8 shrink-0 cursor-pointer items-center gap-2">Forfait<input type="checkbox" className="size-4.5 accent-teal" checked={state === "out"} onChange={(e) => mark(x.id, auto, e.target.checked)} aria-label={`Forfait : ${x.name}`} /></label>}</div>
            </li>
          );
        })}
      </ul>
      {!rows.length && <p className="note">L’effectif de cette équipe n’est pas encore dans les données.</p>}
      <details className="card p-5"><summary className="font-medium">Comment c’est calculé</summary>
        <p className="note mt-3">Loi de Poisson. Contres attendus = temps commun × tirs du joueur par minute × part de ces tirs que Wembanyama contre quand il est sur le terrain ({fr(d.model.tauxProche * 100, 1)} % à moins de 3 m, {fr(d.model.tauxLoin * 100, 1)} % au-delà), corrigée par l’historique du duel, puis multipliée par un coefficient de {fr(d.model.calibration, 2)}. La fatigue au-delà de 34 minutes et l’effet des fautes sont des hypothèses non testées. Les minutes des absents sont réparties entre les joueurs disponibles, pour 240 minutes par équipe.</p>
        <p className="note mt-3">Sur 181 matchs de 2023-24 à 2025-26, le modèle sans ce coefficient prédisait 3,44 contres par match pour 3,46 constatés. Estimation statistique, pas un pronostic de pari.</p></details>
    </div>
  );
}
