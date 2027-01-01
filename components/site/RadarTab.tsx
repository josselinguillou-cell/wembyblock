"use client";
import { RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { calculateBlockProbability } from "@/lib/calculateBlockProbability";
import { key, sum } from "@/lib/format";
import { projectMinutes } from "@/lib/projectMinutes";
import { health, type Health, upcoming } from "@/lib/stats";
import type { ScheduleRow } from "@/lib/types";
import { useDash } from "./context";
import { useI18n } from "./i18n";
import { DOT } from "./TicketBar";
import { Bar, Portrait, Segmented, ShareButton, Tilt, Title } from "./ui";

const PRESETS = [[0, "Out"], [22, "Limit"], [32, "Standard"], [38, "Big"]] as const;
const STORE = "wemby-forfaits";
type Marks = Record<string, Record<string, boolean>>;

/** Ondes autour du portrait ; plus Wembanyama joue, plus elles s'enchaînent vite (de 0,5 à 2,5 fois le rythme de base) */
function Sonar({ minutes, color }: { minutes: number; color: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  // updatePlaybackRate change la vitesse sans faire sauter l'animation en cours.
  useEffect(() => { for (const a of ref.current!.getAnimations({ subtree: true })) a.updatePlaybackRate(0.5 + minutes / 20); }, [minutes]);
  return <span ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 ${color}`}><i className="sonar" /><i className="sonar" /><i className="sonar" /></span>;
}

export function RadarTab() {
  const { tr, rich, num, pct: percent, day, local, dist, injury, pos } = useI18n(), { d, api } = useDash();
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
  if (!g) return <Title sub={tr("radar.noneSub")}>{tr("radar.none")}</Title>;

  const rows = roster.map((o) => { const off = o.state === "out" || !o.x.projectedMinutes, r = calculateBlockProbability(w, o.x, foul, d.model); return { ...o, off, r, pct: off ? 0 : Math.round(r.probability) }; });
  const peak = Math.max(...rows.map((r) => r.pct));
  const starters = new Set(rows.filter((r) => !r.off).sort((a, b) => b.x.projectedMinutes - a.x.projectedMinutes).slice(0, 5).map((r) => r.x.id));
  const total = sum(rows.filter((r) => !r.off).map((r) => r.r.expectedBlocks)), three = 1 - Math.exp(-total) * (1 + total + (total * total) / 2);
  const me = health([d.wembanyama.statut, d.wembanyama.retour], g[0]), title = `Spurs ${g[2] ? "vs" : "@"} ${d.teams[g[1]]}`, changed = Object.keys(marks[g[0]] ?? {}).length;
  const store = (next: Marks) => { const live = new Set(d.schedule.map((s) => s[0]).concat(g[0])); for (const k of Object.keys(next)) if (!live.has(k) || !Object.keys(next[k]).length) delete next[k]; setMarks(next); try { localStorage.setItem(STORE, JSON.stringify(next)); } catch { /* stockage indisponible */ } };
  const mark = (id: string, auto: Health, out: boolean) => { const m = { ...marks[g[0]] }; if (out === (auto === "out")) delete m[id]; else m[id] = out; store({ ...marks, [g[0]]: m }); };
  const last = d.seasons.at(-1)!;
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Title sub={<><i className={`mr-2 inline-block size-2 rounded-full ${DOT[me]}`} />{tr("ticket.wemby")} {tr("common.sentence", { s: me === "ok" ? tr("health.ok").toLowerCase() : tr("common.reason", { s: tr(`health.${me}`).toLowerCase(), why: injury(d.wembanyama.motif) }) })} {me === "out" ? tr("radar.outNote") : ""} {tr("radar.asOf", { date: day(d.meta.releveBlessures, { day: "numeric", month: "long" }) })}</>}>{title}</Title>
        <Segmented label={tr("radar.game")} value={g[0]} onChange={setPick} options={games.map((x) => [x[0], `${x[1]} ${local(x[0], { day: "2-digit", month: "2-digit" })}`])} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-5">
          <div className="flex items-end justify-between gap-4"><label htmlFor="minutes" className="font-medium">{tr("radar.minutes")}</label><output htmlFor="minutes" className="big text-5xl whitespace-nowrap text-teal">{tr("common.minutes", { n: w })}</output></div>
          <input id="minutes" type="range" min="0" max="40" value={w} style={{ "--v": `${(w / 40) * 100}%` } as React.CSSProperties} aria-valuetext={tr("radar.minutesAria", { n: w })} onChange={(e) => setW(+e.target.value)} />
          <div className="num flex justify-between text-[13px] text-mut"><span>0</span><span>{tr("radar.average", { n: num(d.wembanyama.minutes, 1) })}</span><span>40</span></div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{PRESETS.map(([m, l]) => <button key={m} aria-pressed={w === m} onClick={() => setW(m)} className={`btn flex-col gap-0 py-1.5 ${w === m ? "border-accent! bg-accent text-bg" : ""}`}>{tr(`radar.preset${l}`)}<span className={`num text-xs font-normal ${w === m ? "" : "text-mut"}`}>{tr("common.minutes", { n: m })}</span></button>)}</div>
          <button role="switch" aria-checked={foul} onClick={() => setFoul(!foul)} className="mt-5 flex w-full items-center justify-between gap-4 border-t border-line pt-4 text-left">
            <span><span className="font-medium">{tr("radar.foul")}</span><span className="note block">{tr("radar.foulNote", { x: num(d.model.fautes, 2) })}</span></span>
            <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${foul ? "bg-rose" : "bg-dim"}`}><i className={`absolute top-1 left-1 size-5 rounded-full bg-ink transition-transform duration-200 ${foul ? "translate-x-5" : ""}`} /></span>
          </button>
        </div>
        <div className="card flex flex-col justify-between gap-5 p-5" aria-live="polite">
          <div><span className="big text-7xl text-rose">{num(total, 2)}</span><p className="font-medium">{tr("radar.projected")}</p><p className="note">{tr("radar.real", { n: num(last.contres / last.matchs, 2) })}</p></div>
          <div className="border-t border-line pt-4"><span className="big text-5xl text-orange">{percent(three * 100)}</span><p className="font-medium">{tr("radar.three")}</p></div>
          <ShareButton card={() => ({ type: "sim", d, title, code: g[1], when: local(g[0], { day: "numeric", month: "long", year: "numeric" }), minutes: w, foul, total, three, top: rows.filter((r) => !r.off).sort((a, b) => b.r.probability - a.r.probability).slice(0, 5).map((r) => ({ name: r.x.name, pct: r.r.probability })) })} />
        </div>
      </div>
      {changed > 0 && <p className="flex items-center gap-4 text-sm text-mut">{tr("radar.changed", { n: changed })}<button className="btn" onClick={() => store({ ...marks, [g[0]]: {} })}><RotateCcw size={16} aria-hidden="true" />{tr("radar.reset")}</button></p>}
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map(({ x, p, off, pct, r, state, auto, mark: m, never }) => {
          const hot = !off && pct > 60, diff = Math.round(x.projectedMinutes) - Math.round(p.projectedMinutes);
          return (
            <li key={x.id}><Tilt className={`h-full p-4 ${hot ? "border-rose/60! shadow-[0_0_30px_-8px_#EF426F]" : ""}`} data-tip={`${x.name}\n${tr("radar.tipClose", { d: dist(3, 0), n: num(x.paintFGA_per36, 1) })}${x.partEstimee ? ` ${tr("radar.tipEstimate")}` : ""}\n${tr("radar.tipFar", { n: num(x.otherFGA_per36, 1) })}\n${tr("radar.tipBlocks", { n: x.h2hBlocks || tr("radar.tipNone") })}\n${tr("radar.tipShared", { n: Math.round(r.overlapMinutes) })}`}>
              <div className={`flex items-start justify-between gap-3 ${off ? "opacity-45" : ""}`}><div className="flex min-w-0 items-center gap-3"><span className="relative shrink-0">{!off && w > 0 && (hot || pct === peak) && <Sonar minutes={w} color={hot ? "text-rose" : pct >= 35 ? "text-orange" : "text-teal"} />}<span className="relative block"><Portrait name={x.name} size={46} /></span></span><div className="min-w-0"><h3 className="truncate font-sans text-base font-semibold normal-case">{x.name}</h3><p className="text-[13px] text-mut">{pos(x.pos)}{off ? "" : <>{starters.has(x.id) && ` · ${tr("radar.starter")}`} · {tr("common.minutes", { n: Math.round(x.projectedMinutes) })}{diff ? ` (${diff > 0 ? "+" : ""}${diff})` : ""}</>}</p></div></div><span className={`num text-3xl leading-none font-medium ${hot ? "alerte text-rose" : !off && pct >= 35 ? "text-orange" : ""}`}>{off ? "–" : percent(pct)}</span></div>
              <Bar pct={pct} color={hot ? "#EF426F" : pct >= 35 ? "#FF8200" : "#00B2A9"} className={`my-3 ${hot ? "alerte" : ""}`} />
              <div className="flex min-h-8 items-center justify-between gap-2 text-[13px] text-mut"><span>{state === "out" ? (m ? tr("radar.outByYou") : tr("radar.absent", { why: injury(p.blessure?.[2]) })) : !x.projectedMinutes ? tr("radar.noMinutes") : <>{rich("radar.expected", { n: num(r.expectedBlocks, 2) }, { n: (t) => <span className="num text-ink">{t}</span> })}{state === "q" ? tr("radar.unsure", { why: injury(p.blessure?.[2]) }) : never ? tr("radar.never") : ""}</>}</span>
                {p.projectedMinutes > 0 && <label className="flex min-h-8 shrink-0 cursor-pointer items-center gap-2">{tr("health.out")}<input type="checkbox" className="size-4.5 accent-accent" checked={state === "out"} onChange={(e) => mark(x.id, auto, e.target.checked)} aria-label={tr("radar.outAria", { name: x.name })} /></label>}</div>
            </Tilt></li>
          );
        })}
      </ul>
      {!rows.length && <p className="note">{tr("radar.noRoster")}</p>}
      <details className="card p-5"><summary className="font-medium">{tr("radar.how")}</summary>
        <p className="note mt-3">{tr("radar.how1", { near: percent(d.model.tauxProche * 100, 1), far: percent(d.model.tauxLoin * 100, 1), d: dist(3, 0), k: num(d.model.calibration, 2), f: d.model.fatigueSeuil })}</p>
        <p className="note mt-3">{tr("radar.how2", { a: num(3.44, 2), b: num(3.46, 2) })} {tr("radar.how3")}</p></details>
    </div>
  );
}
