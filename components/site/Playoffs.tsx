"use client";
import { motion } from "framer-motion";
import { sn, sum } from "@/lib/format";
import type { Key } from "@/lib/i18n";
import { playoffs, run, type PlayoffGame } from "@/lib/playoffs";
import { useDash } from "./context";
import { useI18n } from "./i18n";
import { Bar, EASE, KV, Portrait } from "./ui";

const { games, series, season } = playoffs, TOP = 4;
const round = (n: number) => `playoffs.r${n}` as Key;
const tint = (n: number) => (n >= 8 ? "#FF8200" : n >= 5 ? "#00B2A9" : "#5C6B7D");

export function PlayoffsTitle() {
  const { d } = useDash(), { tr } = useI18n(), last = series.at(-1)!;
  return <>{tr("playoffs.sub", { games: tr("common.games", { n: run.games }), score: `${last.lost}-${last.won}`, team: d.teams[last.opponent] })}</>;
}

export function Playoffs() {
  const { d } = useDash(), { tr, num, pct } = useI18n(), y = String(season + 1);
  const best = games.filter((g) => g.blk === run.best).map((g) => g.opponent).join(", "), first = run.victims[0];
  const rounds = series.map((s) => { const g = games.filter((x) => x.round === s.round); return { ...s, games: g.length, n: sum(g.map((x) => x.blk)) }; });
  const chart = (title: string, f: (s: (typeof rounds)[number]) => number, digits: number, h: number, color: string) => {
    const mx = Math.max(...rounds.map(f));
    return (
      <div>
        <h3 className="mb-3 text-sm font-medium tracking-wide text-mut">{title}</h3>
        <div className="grid grid-cols-4 items-end gap-3 border-b border-dim">
          {rounds.map((s) => (
            <div key={s.round} style={{ height: h + 44 }} className="flex flex-col items-center justify-end" data-tip={`${tr(round(s.round))}\n${tr("season.tip", { blocks: tr("common.blocks", { n: s.n }), games: tr("common.games", { n: s.games }) })}`}>
              <span className="num mb-1.5 text-lg font-medium sm:text-xl">{num(f(s), digits)}</span>
              <motion.span className="block w-full max-w-20 origin-bottom rounded-t" style={{ height: Math.max((f(s) / mx) * h, 6), background: color }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.35, ease: EASE }} />
            </div>
          ))}
        </div>
      </div>
    );
  };
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="card grid content-start gap-7 p-5">
          {chart(tr("playoffs.total"), (s) => s.n, 0, 170, "#00B2A9")}
          <div>
            {chart(tr("season.average"), (s) => s.n / s.games, 2, 84, "#C4CED4")}
            <div className="mt-2 grid grid-cols-4 gap-3 text-center text-xs leading-snug text-mut sm:text-[13px]">
              {rounds.map((s) => <span key={s.round} className="flex flex-col gap-1 [overflow-wrap:anywhere]"><span className="text-balance">{tr(round(s.round))}</span><span className="num mt-auto text-ink">{s.opponent} <span className={s.won > s.lost ? "text-teal" : "text-mut"}>{s.won}-{s.lost}</span></span></span>)}
            </div>
          </div>
        </div>
        <div className="card p-5">
          <h3 className="text-2xl font-medium">{tr("playoffs.whole", { y })}</h3>
          <p className="note mt-1 mb-4">{tr("playoffs.wholeNote")}</p>
          <KV rows={[
            [tr("season.blocks"), num(run.blocks)], [tr("season.games"), run.games], [tr("season.avg"), num(run.avg("blk"), 2)],
            [tr("season.best"), <span key="b" className="text-orange">{tr("season.bestValue", { n: run.best, teams: best })}<span className="block font-sans text-xs [word-spacing:0]">{tr("playoffs.record")}</span></span>],
            [tr("season.five"), games.filter((g) => g.blk >= 5).length], [tr("season.zero"), games.filter((g) => !g.blk).length], [tr("season.victims"), run.victims.length],
            [tr("season.most"), <span key="v" className="font-sans [word-spacing:0]">{first.name} ({first.n})</span>], [tr("season.fourth"), pct((run.fourth / run.blocks) * 100)], [tr("playoffs.three"), <span key="t" className="text-rose">{run.threes}</span>],
          ]} />
        </div>
      </div>
      <Compare />
      <section className="card p-5" aria-labelledby="po-top">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h3 id="po-top" className="text-xl font-medium">{tr("playoffs.top")}</h3><span className="note">{tr("playoffs.topNote", { n: TOP })}</span></div>
        <ol className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {run.victims.filter((v) => v.n >= TOP).map((v) => (
            <li key={v.name} className="flex items-center gap-3">
              <Portrait name={v.name} />
              <span className="min-w-0 flex-1"><span className="mb-1.5 flex justify-between gap-3"><span className="truncate">{v.name}</span><b className="num font-medium">{v.n}</b></span><Bar pct={(v.n / first.n) * 100} /></span>
            </li>
          ))}
        </ol>
      </section>
      <Log d={d.teams} />
    </>
  );
}

/** La même saison, avant et pendant les playoffs */
function Compare() {
  const { d } = useDash(), { tr, num, pct } = useI18n(), r = d.seasons.find((s) => s.annee === season);
  if (!r) return null;
  const rows: [string, (string | number)[]][] = [
    [tr("playoffs.regular"), [num(r.matchs), num(r.contres), num(r.contres / r.matchs, 2), num(r.pts, 1), num(r.reb, 1), num(r.ast, 1), pct(r.fg, 1)]],
    [tr("season.tabPlayoffs"), [num(run.games), num(run.blocks), num(run.avg("blk"), 2), num(run.avg("pts"), 1), num(run.avg("reb"), 1), num(run.avg("ast"), 1), pct(run.fg, 1)]],
  ];
  return (
    <section className="card p-5" aria-labelledby="po-compare">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h3 id="po-compare" className="text-xl font-medium">{tr("playoffs.compare")}</h3><span className="note">{tr("playoffs.compareNote", { s: sn(season) })}</span></div>
      <div className="-mx-2 overflow-x-auto sm:-mx-3" role="region" aria-labelledby="po-compare" tabIndex={0}>
        <table className="w-full text-sm whitespace-nowrap sm:text-[15px]">
          <thead className="text-xs text-mut"><tr><td />{[tr("season.games"), tr("season.blocks"), tr("season.average"), tr("profile.pts"), tr("profile.reb"), tr("season.ast"), tr("profile.fg")].map((t) => <th key={t} scope="col" className="px-2 py-2 text-right font-medium sm:px-3">{t}</th>)}</tr></thead>
          <tbody>{rows.map(([name, v], k) => (
            <tr key={name} className={`border-t border-line ${k ? "bg-teal/10" : ""}`}>
              <th scope="row" className="px-2 py-2.5 text-left font-normal sm:px-3">{name}</th>
              {v.map((x, i) => <td key={i} className={`num px-2 text-right sm:px-3 ${i === 1 ? "font-medium text-teal" : ""}`}>{x}</td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
    </section>
  );
}

/** Une barre puis une ligne par match */
function Log({ d }: { d: Record<string, string> }) {
  const { tr, num, day } = useI18n(), short = { day: "numeric", month: "short" } as const;
  const score = (g: PlayoffGame) => `${tr(g.us > g.them ? "playoffs.win" : "playoffs.loss")} ${g.us}-${g.them}`;
  const place = (g: PlayoffGame) => `${g.home ? "vs" : "@"} ${g.opponent}`;
  return (
    <section className="card p-5" aria-labelledby="po-log">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h3 id="po-log" className="text-xl font-medium">{tr("playoffs.log")}</h3><span className="note">{tr("playoffs.logNote")}</span></div>
      <div className="flex h-40 items-end gap-0.5 sm:gap-1.5" role="img" aria-label={tr("season.stripAria", { n: games.length })}>
        {games.map((g, i) => (
          <span key={g.date} className={`flex h-full min-w-0 flex-1 flex-col items-center justify-end hover:bg-line ${i && games[i - 1].round !== g.round ? "ml-2 sm:ml-5" : ""}`} data-tip={`${tr("common.blocks", { n: g.blk })}\n${tr("playoffs.game", { round: tr(round(g.round)), n: g.game })}\n${tr("common.against", { team: d[g.opponent] })}\n${day(g.date)}`}>
            <span className="num mb-1 text-xs text-mut">{g.blk}</span>
            <span className="w-full rounded-t-[2px]" style={{ height: g.blk ? `${(g.blk / run.best) * 84}%` : 2, background: tint(g.blk) }} />
          </span>
        ))}
      </div>
      <p className="note mt-3">{tr("playoffs.missed")}</p>
      <div className="-mx-2 mt-4 overflow-x-auto sm:-mx-3" role="region" aria-labelledby="po-log" tabIndex={0}>
        <table className="w-full text-sm whitespace-nowrap">
          <thead className="text-xs text-mut"><tr>{([["playoffs.date", 1], ["playoffs.opponent", 1], ["season.blocks"], ["playoffs.result"], ["playoffs.min"], ["profile.pts"], ["profile.reb"], ["season.ast"]] as [Key, number?][]).map(([k, left]) => <th key={k} scope="col" className={`px-2 py-2 font-medium sm:px-3 ${left ? "text-left" : "text-right"}`}>{tr(k)}</th>)}</tr></thead>
          {series.map((s) => (
            <tbody key={s.round}>
              <tr className="border-t border-line bg-line/40"><th scope="rowgroup" colSpan={8} className="px-2 py-1.5 text-left text-xs font-medium sm:px-3">{tr(round(s.round))} · {d[s.opponent]} <span className="num text-mut">{s.won}-{s.lost}</span></th></tr>
              {games.filter((g) => g.round === s.round).map((g) => (
                <tr key={g.date} className="border-t border-line">
                  <td className="px-2 py-2 sm:px-3">{day(g.date, short)}</td>
                  <td className="num px-2 sm:px-3">{place(g)}</td>
                  <td className="num px-2 text-right text-base font-medium sm:px-3" style={{ color: g.blk >= 8 ? "#FF8200" : g.blk >= 5 ? "#00B2A9" : undefined }}>{g.blk}</td>
                  <td className={`num px-2 text-right sm:px-3 ${g.us > g.them ? "" : "text-mut"}`}>{score(g)}{g.ot > 0 && <span className="ml-1.5 font-sans text-xs text-mut [word-spacing:0]">({g.ot > 1 ? `${g.ot} ` : ""}{tr("common.overtimeShort")})</span>}</td>
                  {[num(Math.round(g.min)), g.pts, g.reb, g.ast].map((v, i) => <td key={i} className="num px-2 text-right sm:px-3">{v}</td>)}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </section>
  );
}
