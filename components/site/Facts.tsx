"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import type { playersFacts, radarFacts, replayFacts, reviewFacts, statsFacts } from "@/lib/facts";
import type { Key } from "@/lib/i18n";
import { jobImage, JOBS } from "@/lib/jobs";
import { useI18n } from "./i18n";

/** Résumé écrit dans le HTML de chaque page (lib/facts.ts), visible sous la vue interactive */
const Box = ({ title, children }: { title: string; children: ReactNode }) => <section className="pane mt-12 px-4 py-6 sm:p-7"><i aria-hidden="true" className="raies mb-4 w-16" /><h2 className="text-2xl font-semibold sm:text-3xl">{title}</h2>{children}</section>;
const Lead = ({ children }: { children: ReactNode }) => <p className="mt-3 max-w-3xl leading-relaxed">{children}</p>;
const Row = ({ a, b, c }: { a: ReactNode; b?: ReactNode; c: ReactNode }) => <li className="flex items-baseline justify-between gap-3 border-b border-line py-2 text-sm"><span className="min-w-0"><b className="font-medium">{a}</b>{b && <span className="text-mut"> · {b}</span>}</span><span className="num shrink-0">{c}</span></li>;
const LIST = "mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3";

export function StatsFacts({ f }: { f: ReturnType<typeof statsFacts> }) {
  const { tr, num, longDay } = useI18n();
  const head = [tr("common.season"), tr("facts.games"), tr("common.blocksLabel"), tr("facts.perGame"), tr("facts.points"), tr("facts.rebounds")];
  return (
    <Box title={tr("facts.statsTitle")}>
      <Lead>{tr("facts.stats", { total: f.total, games: f.games, avg: num(f.total / f.games, 2), record: f.record })} {tr("facts.playoffs", { n: f.playoffs })}</Lead>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[40rem] text-sm">
        <thead><tr className="text-mut">{head.map((h, i) => <th key={h} scope="col" className={`border-b border-dim py-2 pl-3 font-medium first:pl-0 ${i ? "text-right" : "text-left"}`}>{h}</th>)}</tr></thead>
        <tbody>{f.seasons.map((s) => <tr key={s.season} className="border-b border-line"><th scope="row" className="num py-2 text-left font-medium">{s.season}</th>{[num(s.games), num(s.blocks), num(s.blocks / s.games, 2), num(s.pts, 1), num(s.reb, 1)].map((v, i) => <td key={i} className="num py-2 text-right">{v}</td>)}</tr>)}</tbody>
      </table></div>
      <p className="note mt-3">{tr("facts.asOf", { date: longDay(f.date) })}</p>
    </Box>
  );
}

export function PlayersFacts({ f }: { f: ReturnType<typeof playersFacts> }) {
  const { tr, longDay } = useI18n(), [first] = f.top;
  return (
    <>
      <Box title={tr("facts.topTitle")}>
        <Lead>{tr("facts.players", { n: f.n, name: first.name, k: first.n })}</Lead>
        <ol className={LIST}>{f.top.map((p) => <Row key={p.name} a={p.name} b={p.team} c={tr("common.blocks", { n: p.n })} />)}</ol>
        <p className="note mt-3">{tr("facts.asOf", { date: longDay(f.date) })}</p>
      </Box>
      <Box title={tr("facts.neverTitle")}>
        <Lead>{tr("facts.never")}</Lead>
        <ul className={LIST}>{f.never.map((p) => <Row key={p.name} a={p.name} b={p.team} c={tr("common.minutes", { n: p.min })} />)}</ul>
      </Box>
    </>
  );
}

export function ReplayFacts({ f }: { f: ReturnType<typeof replayFacts> }) {
  const { tr, day, quarterShort } = useI18n();
  return (
    <Box title={tr("facts.replayTitle")}>
      <Lead>{tr("facts.replay", { total: f.total, n: f.last.length })}</Lead>
      <ol className={LIST}>{f.last.map((c, i) => <Row key={i} a={c.name} b={c.team} c={`${day(c.date, { day: "numeric", month: "short" })} · ${quarterShort(c.quarter)} ${c.clock}`} />)}</ol>
    </Box>
  );
}

export function RadarFacts({ f }: { f: NonNullable<ReturnType<typeof radarFacts>> }) {
  const { tr, pct, longDay } = useI18n(), teams = ["San Antonio Spurs", f.opponent];
  const [home, away] = f.home ? teams : teams.toReversed();
  return (
    <Box title={tr("facts.radarTitle")}>
      <Lead>{tr("facts.radar", { home, away, date: longDay(f.date), n: f.minutes })}</Lead>
      <ol className={LIST}>{f.top.map((p) => <Row key={p.name} a={p.name} c={pct(p.pct)} />)}</ol>
    </Box>
  );
}

/** Prévision gardée avant le dernier match, face aux contres réels */
export function RadarReview({ f }: { f: NonNullable<ReturnType<typeof reviewFacts>> }) {
  const { tr, num, pct, longDay } = useI18n(), teams = ["San Antonio Spurs", f.team], [home, away] = f.home ? teams : teams.toReversed();
  return (
    <Box title={tr("review.title")}>
      <p className="mt-2 text-sm text-mut">{tr("review.game", { home, away, date: longDay(f.date) })}</p>
      <div className="card mt-4 max-w-3xl p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-4">
          <p><span className="big block text-5xl text-mut">{num(f.expected, 1)}</span><span className="text-sm">{tr("review.expected")}</span></p>
          <p><span className="big block text-5xl text-orange">{num(f.blocks)}</span><span className="text-sm">{tr("review.real")}</span></p>
        </div>
        <p className="mt-4 border-t border-line pt-4 font-medium">{tr("review.verdict", { hit: f.hit, top: f.top })}</p>
        <table className="mt-3 w-full text-sm">
          <thead><tr className="text-left text-mut"><th scope="col" className="py-2 font-medium">{tr("common.player")}</th><th scope="col" className="w-[34%] py-2 font-medium">{tr("review.radar")}</th><th scope="col" className="w-20 py-2 text-right font-medium">{tr("review.blocks")}</th></tr></thead>
          <tbody>{f.rows.map((r) => (
            <tr key={r.name} className="border-t border-line">
              <th scope="row" className={`py-2.5 pr-3 text-left font-medium ${r.n ? "" : "text-mut"}`}>{r.name}</th>
              <td className="py-2.5"><span className="flex items-center gap-2"><span className="num w-11 shrink-0">{r.pct == null ? "–" : pct(r.pct)}</span><span aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded bg-line"><i className={`block h-full rounded ${r.n ? "bg-teal" : "bg-dim"}`} style={{ width: `${r.pct ?? 0}%` }} /></span></span></td>
              <td className="py-2.5 text-right">{r.n ? <b className="num inline-grid size-7 place-items-center rounded-full bg-orange text-bg">{num(r.n)}</b> : <span className="num inline-grid size-7 place-items-center text-mut">0</span>}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="note mt-3 max-w-3xl">{tr("review.note", { n: f.minutes })}</p>
    </Box>
  );
}

/** Les sept métiers, chacun avec son vrai contre et son mini-jeu ; `rules` : la règle du jeu à la place du contre */
export function JobsList({ rules }: { rules?: boolean }) {
  const { tr, num, quarter, longDay } = useI18n();
  return (
    <ul className="fiesta mt-5 grid gap-4 md:grid-cols-2">
      {JOBS.map((j) => { const [a, x, b, y] = j.score; return (
        <li key={j.id} className="card coiffe flex items-center gap-4 overflow-hidden pr-5">
          {/* Dessin vectoriel du site : rien à optimiser côté serveur. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={jobImage(j.id)} alt="" width={200} height={250} loading="lazy" decoding="async" className="h-full min-h-40 w-28 shrink-0 self-stretch object-cover sm:w-32" />
          <div className="min-w-0 py-4">
          <h3 className="text-xl font-semibold">{tr(`jobs.${j.id}.name` as Key)}</h3>
          <p className="mt-2 text-sm leading-relaxed">{rules ? tr(`games.${j.id}` as Key) : tr("jobs.customer", { n: j.customers.length, names: j.customers.join(", ") })}</p>
          {!rules && <p className="mt-1 text-sm text-mut">{[`${a} ${num(x)}, ${b} ${num(y)}`, quarter(j.quarter), longDay(j.date)].join(" · ")}</p>}
          <a className={rules ? "btn btn-on mt-4" : "mt-2 inline-flex min-h-11 items-center text-sm underline underline-offset-2"} href={`/jeux/${j.id}.html`}>{tr("jobs.play")}</a>
          </div>
        </li>
      ); })}
    </ul>
  );
}

export function JobsFacts() {
  const { tr, lang } = useI18n();
  return <Box title={tr("facts.jobsTitle")}><Lead>{tr("facts.jobs")} <Link className="underline underline-offset-2" href={`/${lang}/games`}>{tr("games.title")}</Link></Lead><JobsList /></Box>;
}
