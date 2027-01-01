"use client";
import { Play } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { type BoxScore, nickname, useBoxScores } from "@/hooks/useBoxScores";
import { useGeoVideoSource } from "@/hooks/useGeoVideoSource";
import { gamesOf } from "@/lib/stats";
import type { GameRow } from "@/lib/types";
import { playlist, type Region, sourcesOf, watchUrl } from "@/lib/videoSources";
import { useDash } from "./context";
import { useI18n } from "./i18n";
import { Chip, SeasonPicker, Select } from "./ui";
import { ExtLink, Streams, VideoPlayer } from "./VideoPlayer";

const NOTHING = () => {};
const keyOf = (g: GameRow) => `${g[0]}-${g[1]}`, won = (b: BoxScore) => b.score[0] > b.score[1], PAGE = 12;

/** Onglet Highlights : un match en grand (vidéo, statistiques), puis la liste de tous les matchs joués par Wembanyama */
export function GamesTab() {
  const { tr, day } = useI18n(), { d, season } = useDash(), boxes = useBoxScores(), top = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState(() => keyOf(d.games.at(-1)!)), [video, setVideo] = useState(false), [forty, setForty] = useState(false), [opp, setOpp] = useState(""), [limit, setLimit] = useState(PAGE);
  const filmed = useMemo(() => new Set(d.games.filter((g) => sourcesOf(d, { date: g[0], opponent: g[1] }).length).map(keyOf)), [d]);
  const teams = useMemo(() => [...new Set(d.games.map((g) => g[1]))].map((t): [string, string] => [t, d.teams[t]]).sort((a, b) => a[1].localeCompare(b[1])), [d]);
  if (boxes === "failed") return <p role="alert">{tr("replay.error")}</p>;
  if (!boxes) return <div className="grid gap-4" aria-busy="true"><div className="sk h-96" role="status" aria-label={tr("site.loading")} /><div className="sk h-40" /></div>;
  const game = d.games.find((g) => keyOf(g) === picked)!;
  const list = gamesOf(d, season).filter((g) => (!video || filmed.has(keyOf(g))) && (!forty || (boxes[keyOf(g)]?.wemby.pts ?? 0) >= 40) && (!opp || g[1] === opp)).reverse();
  const pick = (k: string) => { setPicked(k); top.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
  return (
    <div className="grid gap-10">
      <div ref={top} className="scroll-mt-24"><Game key={picked} game={game} box={boxes[picked]} /></div>
      <section>
        <h2 className="text-2xl font-semibold sm:text-3xl">{tr("replay.all")}</h2>
        <div className="mt-4 flex flex-wrap gap-2.5"><SeasonPicker /><Chip on={video} onClick={() => setVideo(!video)}>{tr("replay.withVideo")}</Chip><Chip on={forty} onClick={() => setForty(!forty)}>{tr("replay.forty")}</Chip><div className="w-full sm:w-60"><Select label={tr("court.opponent")} value={opp} onChange={setOpp} options={[["", tr("replay.opponents")], ...teams]} /></div></div>
        {!list.length && <p className="note mt-4">{tr("replay.none")}</p>}
        {list.length > 0 && (
          <ul className="card mt-4 divide-y divide-line overflow-hidden">
            {list.slice(0, limit).map((g) => {
              const k = keyOf(g), b = boxes[k], team = nickname(d.teams[g[1]]), seen = filmed.has(k);
              return (
                <li key={k}>
                  <button aria-current={k === picked || undefined} onClick={() => pick(k)} className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-left transition-colors duration-200 lg:grid-cols-[7.5rem_minmax(0,1.3fr)_8rem_minmax(0,1.6fr)_7rem] ${k === picked ? "bg-accent/12" : "hover:bg-line/40"}`}>
                    <span className="text-sm text-mut max-lg:order-3">{day(g[0])}</span>
                    <span className="font-semibold max-lg:order-1">{b ? tr(b.home ? "replay.vs" : "replay.at", { team }) : tr("common.against", { team })}</span>
                    <span className="big text-xl whitespace-nowrap max-lg:order-2 max-lg:text-right">{b && <><span className={`mr-2 ${won(b) ? "text-teal" : "text-rose"}`}>{tr(won(b) ? "replay.winShort" : "replay.lossShort")}</span>{b.score.join("-")}</>}</span>
                    <span className="flex flex-wrap items-baseline gap-x-3.5 text-sm text-mut max-lg:order-5 max-lg:col-span-2">{b && ([["ptsShort", b.wemby.pts], ["rebShort", b.wemby.reb]] as const).map(([l, n]) => <span key={l}><b className="big mr-1 text-xl text-ink">{n}</b>{tr(`replay.${l}`)}</span>)}<span><b className="big mr-1 text-xl text-ink">{g[2]}</b><span className="lowercase">{tr("replay.blk", { n: g[2] })}</span></span></span>
                    <span className={`flex items-center justify-end gap-1.5 text-sm max-lg:order-4 ${seen ? "text-accent" : "text-mut"}`}>{seen && <Play size={12} fill="currentColor" aria-hidden="true" />}{tr(seen ? "replay.video" : "replay.statsOnly")}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {list.length > limit && <button className="btn mt-3 w-full" onClick={() => setLimit(limit + 24)}>{tr("replay.more", { n: Math.min(24, list.length - limit) })}</button>}
        <p className="note mt-4">{tr("replay.note")}</p>
      </section>
    </div>
  );
}

function Game({ game, box: b }: { game: GameRow; box?: BoxScore }) {
  const { tr, num, pct, day } = useI18n(), { d, open } = useDash(), [date, opponent, blocks] = game, team = nickname(d.teams[opponent]);
  const clips = useMemo(() => d.clips.flatMap((c, i) => (c.date === date && c.opponent === opponent ? [i] : [])), [d, date, opponent]);
  const w = b?.wemby, sign = (n: number) => (n > 0 ? `+${num(n)}` : n < 0 ? `−${num(-n)}` : "0");
  const rows = b && ([["fgPct", 1], ["tpPct", 1], ["rebTeam", 0], ["ast", 0], ["blk", 0], ["paint", 0], ["turnovers", 0]] as const).map(([l, p], i) => ({ l: tr(`replay.${l}`, { n: 2 }), v: [b.spurs[i], b.opp[i]], show: (n: number) => (p ? pct(n) : num(n)), max: Math.max(b.spurs[i], b.opp[i], 1) }));
  return (
    <div className="grid gap-4">
      <header className="pane flex flex-wrap items-end justify-between gap-x-6 gap-y-1 p-4 sm:p-5">
        <div>
          <p className="text-mut">{[day(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }), b && tr(b.home ? "replay.home" : "replay.away")].filter(Boolean).join(" · ")}</p>
          <h1 className="mt-1 flex flex-wrap gap-x-[0.35em] text-4xl font-semibold sm:text-5xl"><span className="whitespace-nowrap">Spurs {b?.score[0]}</span><span className="whitespace-nowrap text-mut">{team} {b?.score[1]}</span></h1>
        </div>
        {b && <p className={`font-semibold ${won(b) ? "text-teal" : "text-rose"}`}>{tr(won(b) ? "replay.win" : "replay.loss")}{b.periods[0].length > 4 && <span className="font-normal text-mut"> · {tr("replay.overtime")}</span>}</p>}
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[1.75fr_1fr]">
        <Recap game={game} team={team} />
        <section className="card p-5">
          <h2 className="text-2xl font-medium">Victor Wembanyama</h2>
          {w ? (
            <>
              <p className="mt-3 flex items-baseline gap-3"><span className="big text-8xl">{num(w.pts)}</span><span className="text-lg">{tr("replay.points", { n: w.pts })}<span className="block text-sm text-mut">{tr("replay.inMinutes", { n: w.min })}</span></span></p>
              <dl className="mt-4 grid grid-cols-4 gap-2">{(["blk", "reb", "ast", "stl"] as const).map((k) => <div key={k} className="flex flex-col-reverse justify-end"><dt className="text-[13px] leading-tight wrap-break-word text-mut">{tr(`replay.${k}`, { n: w[k] })}</dt><dd className={`big text-4xl ${k === "blk" ? "text-accent" : ""}`}>{num(w[k])}</dd></div>)}</dl>
              <dl className="mt-4">{([["fg", w.fg.join("/")], ["tp", w.tp.join("/")], ["ft", w.ft.join("/")], ["pm", sign(w.pm)]] as const).map(([l, v]) => <div key={l} className="flex justify-between gap-4 border-t border-line py-2 text-[15px]"><dt className="text-mut">{tr(`replay.${l}`)}</dt><dd className="num">{v}</dd></div>)}</dl>
            </>
          ) : <p className="note mt-3">{tr("replay.noStats")}</p>}
          {clips.length > 0 && <button className="btn mt-3 w-full" onClick={() => open(clips)}>{tr("replay.seeBlocks", { n: blocks })}</button>}
        </section>
      </div>
      {b && rows && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <section className="card p-5">
            <h2 className="text-2xl font-medium">{tr("replay.team", { team })}</h2>
            <p aria-hidden="true" className="mt-3 flex justify-between gap-3 font-semibold"><span className="text-teal">Spurs</span><span>{team}</span></p>
            <dl className="mt-2 grid gap-3">{rows.map((r) => (
              <div key={r.l} className="grid grid-cols-[3.5rem_1fr_3.5rem] items-center gap-x-3">
                <dt className="col-start-2 row-start-1 text-center text-sm text-mut">{r.l}</dt>
                <dd className="big col-start-1 row-span-2 row-start-1 text-xl"><span className="sr-only">Spurs </span>{r.show(r.v[0])}</dd>
                <dd className="big col-start-3 row-span-2 row-start-1 text-right text-xl"><span className="sr-only">{team} </span>{r.show(r.v[1])}</dd>
                <dd aria-hidden="true" className="col-start-2 row-start-2 mt-1 grid grid-cols-2 gap-1"><i className="h-1.5 justify-self-end rounded bg-teal" style={{ width: `${(r.v[0] / r.max) * 100}%` }} /><i className="h-1.5 rounded bg-mut/60" style={{ width: `${(r.v[1] / r.max) * 100}%` }} /></dd>
              </div>
            ))}</dl>
          </section>
          <section className="card p-5">
            <h2 className="text-2xl font-medium">{tr("replay.best")}</h2>
            <table className="mt-3 w-full text-[15px]">
              <thead className="text-[13px] text-mut"><tr><th scope="col" className="pb-1.5 text-left font-medium">{tr("common.player")}</th>{[tr("common.points"), tr("common.rebounds"), tr("replay.ast", { n: 2 })].map((h) => <th key={h} scope="col" className="pb-1.5 pl-2 text-right font-medium">{h}</th>)}</tr></thead>
              <tbody>{b.best.map(([name, ...v]) => <tr key={name} className={`border-t border-line ${name === "Victor Wembanyama" ? "font-semibold text-accent" : "font-normal"}`}><th scope="row" className="py-2 text-left" style={{ fontWeight: "inherit" }}>{name}</th>{v.map((n, i) => <td key={i} className="num py-2 text-right">{n}</td>)}</tr>)}</tbody>
            </table>
            <div className="mt-5 overflow-x-auto"><table className="w-full text-[15px]">
              <thead className="text-[13px] text-mut"><tr><th scope="col" className="pb-1.5 text-left font-medium">{tr("replay.periods")}</th>{b.periods[0].map((_, i) => <th key={i} scope="col" className="pb-1.5 pl-2 text-right font-medium">{i < 4 ? tr("replay.period", { n: i + 1 }) : tr("common.overtimeShort")}</th>)}<th scope="col" className="pb-1.5 pl-2 text-right font-medium">{tr("replay.total")}</th></tr></thead>
              <tbody>{["Spurs", team].map((t, i) => <tr key={t} className="border-t border-line"><th scope="row" className="py-2 text-left font-normal">{t}</th>{b.periods[i].map((n, q) => <td key={q} className="num py-2 pl-2 text-right">{n}</td>)}<td className="num py-2 pl-2 text-right font-semibold">{b.score[i]}</td></tr>)}</tbody>
            </table></div>
          </section>
        </div>
      )}
    </div>
  );
}

/** Vidéo du match : celles de video_overrides.json. Le lecteur n'est chargé qu'au clic. */
function Recap({ game, team }: { game: GameRow; team: string }) {
  const { lang, tr, longDay } = useI18n(), { d, config } = useDash(), order = useGeoVideoSource(lang, config.iframe), [playing, setPlaying] = useState(false), [picked, setPicked] = useState<Region | null>(null);
  // Recréé à chaque match choisi (key) : la liste des vidéos ne change pas ensuite.
  const [all] = useState(() => sourcesOf(d, { date: game[0], opponent: game[1] })), sources = useMemo(() => (order ? playlist(all, order, picked) : []), [all, order, picked]);
  const [date, opponent] = game, searchUrl = `https://www.youtube.com/results?${new URLSearchParams({ search_query: tr("clip.queryGame", { team: d.teams[opponent], date: longDay(date) }) })}`;
  const poster = <span aria-hidden="true" className="absolute inset-0 grid grid-cols-2 place-items-center font-disp text-[clamp(3.5rem,11vw,8.5rem)] leading-none font-bold text-white/15"><span>SAS</span><span>{opponent}</span></span>;
  const frame = "group relative grid aspect-video w-full place-items-center overflow-hidden rounded-lg border border-line", look = `${frame} bg-[linear-gradient(115deg,#00605c_0_49.8%,#141a24_50%)]`;
  const button = <><span className="relative grid size-16 place-items-center rounded-full bg-ink text-bg transition-transform duration-200 group-hover:scale-107 sm:size-20"><Play size={30} fill="currentColor" aria-hidden="true" className="ml-1" /></span><span className="absolute inset-x-4 bottom-3 text-center text-sm font-medium">{tr("replay.recap")}</span></>;
  if (!all.length) return <div className={`${frame} bg-card`}>{poster}<div className="relative grid justify-items-center gap-3 p-4 text-center"><p className="text-balance">{tr("replay.noVideo")}</p><ExtLink href={searchUrl}>{tr("replay.find")}</ExtLink></div></div>;
  if (!config.iframe) return <a className={look} href={watchUrl(all[0].youtubeId, all[0].skip ?? 0)} target="_blank" rel="noopener noreferrer" aria-label={tr("replay.play", { team })}>{poster}{button}</a>;
  if (playing && order) return <div className="pane p-3"><VideoPlayer recap sources={sources} all={all} onPick={setPicked} title={tr("replay.play", { team })} short={false} onEnd={NOTHING} searchUrl={searchUrl} nbaUrl={null} /></div>;
  return (
    <div className="pane p-3">
      <button className={look} onClick={() => setPlaying(true)} aria-label={tr("replay.play", { team })}>{poster}{button}</button>
      <Streams all={all} now={sources[0] ?? null} onPick={(s) => { setPicked(s.region); setPlaying(true); }} />
    </div>
  );
}
