"use client";
import { CirclePlay, Play } from "lucide-react";
import { useMemo, useState } from "react";
import { sn } from "@/lib/format";
import { sourcesOf } from "@/lib/videoSources";
import { blocksOf, clipLabel, detailed, span, tone } from "@/lib/stats";
import { useDash } from "./context";
import { CourtChart } from "./CourtChart";
import { useI18n } from "./i18n";
import { Action, Chip, SeasonPicker, Select, Title } from "./ui";

export function CourtTab() {
  const { tr, day, quarterShort } = useI18n(), { d, season, open, config } = useDash(), [three, setThree] = useState(false), [clutch, setClutch] = useState(false), [video, setVideo] = useState(false), [opp, setOpp] = useState(""), [limit, setLimit] = useState(12), [playing, setPlaying] = useState<boolean | null>(null);
  const list = useMemo(() => blocksOf(d, season).filter((i) => { const c = d.clips[i]; return (!three || c.shotType === "3PT") && (!clutch || d.blocks[i][7]) && (!video || sourcesOf(d, c).length > 0) && (!opp || c.opponent === opp); }).reverse(), [d, season, three, clutch, video, opp]);
  const teams = useMemo(() => [...new Set(d.clips.map((c) => c.opponent))].map((t): [string, string] => [t, d.teams[t]]).sort((a, b) => a[1].localeCompare(b[1])), [d]);
  const known = season === "all" || detailed(d).includes(season), timed = list.findIndex((i) => sourcesOf(d, d.clips[i]).some((s) => s.start != null));
  // Ouvrir une vidéo met la lecture du terrain en pause.
  const watch = (at: number) => { setPlaying(false); open(list, at); };
  return (
    <div className="grid gap-5">
      <Title sub={known ? tr("court.sub", { s: season === "all" ? tr("common.span", span(d)) : sn(season) }) : undefined}>{known ? tr("common.blocks", { n: list.length }) : tr("court.missing", { s: sn(season as number) })}</Title>
      <p className="flex items-start gap-2 text-sm leading-relaxed text-ink/80"><CirclePlay size={17} aria-hidden="true" className="mt-[3px] shrink-0 text-teal" />{tr("court.progress")}</p>
      <div className="flex flex-wrap gap-2.5"><SeasonPicker /><Chip on={three} onClick={() => setThree(!three)}>{tr("court.threes")}</Chip><Chip on={clutch} onClick={() => setClutch(!clutch)}>{tr("court.clutch")}</Chip><Chip on={video} onClick={() => setVideo(!video)}>{tr("court.withVideo")}</Chip><div className="w-full sm:w-60"><Select label={tr("court.opponent")} value={opp} onChange={setOpp} options={[["", tr("court.allOpponents")], ...teams]} /></div></div>
      <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <CourtChart list={list} playing={playing} setPlaying={setPlaying} />
        <div className="card p-5">
          <div className="flex items-center justify-between gap-3"><h3 className="text-2xl font-medium">{tr("court.library")}</h3>{list.length > 0 && <Action className="btn-on" onClick={() => watch(Math.max(0, timed))}>{config.iframe && timed >= 0 ? <><Play size={16} aria-hidden="true" />{tr("court.playAll")}</> : tr("court.browse")}</Action>}</div>
          {!list.length && <p className="note mt-4">{known ? tr("court.none") : tr("court.import")}</p>}
          <ul className="mt-3">{list.slice(0, limit).map((i, k) => { const c = d.clips[i]; return <li key={i} className="flex items-center justify-between gap-3 border-t border-line py-2.5"><span className="min-w-0 text-[15px] leading-snug"><i className="mr-2 inline-block size-2.5 rounded-full" style={{ background: tone(d, i) }} />{c.victimName}<span className="block text-[13px] text-mut">{c.opponent}, {day(c.date)}, {quarterShort(c.quarter)} <span className="num">{c.clock}</span></span></span><button className="btn shrink-0 px-3 text-[13px]" onClick={() => watch(k)} aria-label={`${tr(clipLabel(d, i))}, ${c.victimName}, ${day(c.date)}`}>{tr(clipLabel(d, i))}</button></li>; })}</ul>
          {list.length > limit && <button className="btn mt-3 w-full" onClick={() => setLimit(limit + 24)}>{tr("court.more", { n: Math.min(24, list.length - limit) })}</button>}
        </div>
      </div>
      <p className="note">{tr("court.note")}</p>
    </div>
  );
}
