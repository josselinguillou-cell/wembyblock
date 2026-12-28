"use client";
import { Box, Play } from "lucide-react";
import { useMemo, useState } from "react";
import { COURT, HEX, hexbins, ISO, isoPoint, ramp, VIEW } from "@/lib/court";
import { metres, sn } from "@/lib/format";
import { sourcesOf } from "@/lib/videoSources";
import { blocksOf, clipLabel, detailed, span, tone } from "@/lib/stats";
import { useDash } from "./context";
import { useI18n } from "./i18n";
import { LiveShots } from "./LiveShots";
import { Action, Bar, Chip, SeasonPicker, Segmented, Select, Title } from "./ui";

const COLORS = ["#00B2A9", "#00B2A9", "#C4CED4", "#EF426F"];

export function CourtTab() {
  const { tr, pct, day, dist, quarter, quarterShort } = useI18n(), { d, season, open, config } = useDash(), [three, setThree] = useState(false), [clutch, setClutch] = useState(false), [video, setVideo] = useState(false), [opp, setOpp] = useState(""), [mode, setMode] = useState<"pts" | "hex">("pts"), [iso, setIso] = useState(false), [limit, setLimit] = useState(12);
  const list = useMemo(() => blocksOf(d, season).filter((i) => { const c = d.clips[i]; return (!three || c.shotType === "3PT") && (!clutch || d.blocks[i][7]) && (!video || sourcesOf(d, c).length > 0) && (!opp || c.opponent === opp); }).reverse(), [d, season, three, clutch, video, opp]);
  const placed = useMemo(() => list.filter((i) => d.clips[i].x != null).sort((a, b) => +(d.clips[a].shotType === "3PT") - +(d.clips[b].shotType === "3PT")), [d, list]);
  const hex = useMemo(() => (mode === "hex" ? hexbins(placed.map((i) => [d.clips[i].x!, d.clips[i].y!])) : []), [d, mode, placed]), most = Math.max(1, ...hex.map((h) => h.n));
  const shots = useMemo(() => placed.map((i) => ({ x: d.clips[i].x!, y: d.clips[i].y!, three: d.clips[i].shotType === "3PT" })), [d, placed]);
  const zones = useMemo(() => { const z = [0, 0, 0, 0]; for (const i of placed) z[d.blocks[i][5]!]++; return z; }, [d, placed]);
  const teams = useMemo(() => [...new Set(d.clips.map((c) => c.opponent))].map((t): [string, string] => [t, d.teams[t]]).sort((a, b) => a[1].localeCompare(b[1])), [d]);
  const known = season === "all" || detailed(d).includes(season), timed = list.findIndex((i) => sourcesOf(d, d.clips[i]).some((s) => s.start != null)), lost = list.length - placed.length, guess = placed.filter((i) => d.clips[i].estimated).length;
  const board = [isoPoint(-30, -12, 95), isoPoint(30, -12, 95), isoPoint(30, -12, 130), isoPoint(-30, -12, 130)], foot = isoPoint(0, -40), neck = isoPoint(0, -12, 100), rim = isoPoint(0, 0, 100);
  return (
    <div className="grid gap-5">
      <Title sub={known ? tr("court.sub", { s: season === "all" ? tr("common.span", span(d)) : sn(season) }) : undefined}>{known ? tr("common.blocks", { n: list.length }) : tr("court.missing", { s: sn(season as number) })}</Title>
      <div className="flex flex-wrap gap-2.5"><SeasonPicker /><Chip on={three} onClick={() => setThree(!three)}>{tr("court.threes")}</Chip><Chip on={clutch} onClick={() => setClutch(!clutch)}>{tr("court.clutch")}</Chip><Chip on={video} onClick={() => setVideo(!video)}>{tr("court.withVideo")}</Chip><div className="w-full sm:w-60"><Select label={tr("court.opponent")} value={opp} onChange={setOpp} options={[["", tr("court.allOpponents")], ...teams]} /></div></div>
      <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><Segmented label={tr("court.display")} value={mode} onChange={setMode} options={[["pts", tr("court.dots")], ["hex", tr("court.density")]]} /><button aria-pressed={iso} className={`btn ${iso ? "border-ink! bg-ink text-bg" : ""}`} onClick={() => setIso(!iso)}><Box size={17} aria-hidden="true" />{tr("court.iso")}</button></div>
          <svg viewBox={VIEW} className="mt-4 block w-full" role="group" aria-label={tr("court.aria")}>
            <g style={{ transform: iso ? `matrix(${ISO.join(",")})` : "matrix(1,0,0,1,0,0)", transition: "transform .35s var(--ease-out)" }}>
              <path d="M-250 -52H250V298H-250Z" fill={iso ? "#0c1015" : "none"} />
              <path d="M-80 -52H80V138H-80Z" fill="#00B2A9" fillOpacity=".09" />
              <path d={COURT} fill="none" stroke="#4A5666" strokeWidth="1.6" />
              <circle r="7.5" fill="none" stroke="#FF8200" strokeWidth="2.4" opacity={iso ? 0.35 : 1} />
              {mode === "pts" ? placed.map((i) => { const c = d.clips[i]; return <circle key={i} className="pt" cx={c.x!} cy={c.y!} r={c.shotType === "3PT" ? 6 : 5} fill={tone(d, i)} fillOpacity={c.estimated ? 0.4 : c.shotType === "3PT" ? 1 : 0.8} style={c.estimated && { stroke: tone(d, i), strokeWidth: 1.5 }} onClick={() => open(list, list.indexOf(i))} data-tip={`${c.victimName}\n${tr("common.against", { team: c.opponent })}, ${day(c.date)}\n${quarter(c.quarter)}, ${c.clock}\n${c.estimated === "place" ? "" : `${tr("court.shotFrom", { d: dist(metres(c.x!, c.y!)) })}\n`}${c.estimated ? tr("court.estimated") : ""}`.trim()} />; })
                : hex.map((h) => <path key={`${h.x},${h.y}`} d={HEX} transform={`translate(${h.x.toFixed(1)} ${h.y.toFixed(1)})`} fill={ramp(most > 1 ? Math.log(h.n) / Math.log(most) : 1)} data-tip={`${tr("common.blocks", { n: h.n })}\n${tr("court.share", { p: pct((h.n / placed.length) * 100, 1) })}`} />)}
              <LiveShots shots={shots} />
            </g>
            <g pointerEvents="none" fill="none" strokeLinejoin="round" style={{ opacity: iso ? 1 : 0, transition: "opacity .25s" }}><path d={`M${foot.join(" ")}L${foot[0]} ${neck[1] + 12}L${neck.join(" ")}`} stroke="#5C6B7D" strokeWidth="3" /><path d={`M${board.map((p) => p.join(" ")).join("L")}Z`} fill="#F8FAFC" fillOpacity=".14" stroke="#F8FAFC" strokeWidth="1.8" /><ellipse cx={rim[0]} cy={rim[1]} rx="7" ry="4" stroke="#FF8200" strokeWidth="2.6" /></g>
          </svg>
          <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">{([0, 1, 2, 3] as const).map((i) => <div key={i}><p className="text-[13px] text-mut">{tr(`zones.${i}`)}</p><p className="num mb-1.5 text-lg font-medium">{pct(placed.length ? (zones[i] / placed.length) * 100 : 0)}</p><Bar pct={placed.length ? (zones[i] / placed.length) * 100 : 0} color={COLORS[i]} /></div>)}</div>
          {guess > 0 && <p className="note mt-4 flex gap-2"><i className="mt-1 size-2.5 shrink-0 rounded-full border-[1.5px] border-teal bg-teal/30" aria-hidden="true" />{tr("court.estimatedNote", { blocks: tr("common.blocks", { n: guess }) })}</p>}
          {lost > 0 && <p className="note mt-4">{tr("court.lost", { blocks: tr("common.blocks", { n: lost }) })}</p>}
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between gap-3"><h3 className="text-2xl font-medium">{tr("court.library")}</h3>{list.length > 0 && <Action className="btn-on" onClick={() => open(list, Math.max(0, timed))}>{config.iframe && timed >= 0 ? <><Play size={16} aria-hidden="true" />{tr("court.playAll")}</> : tr("court.browse")}</Action>}</div>
          {!list.length && <p className="note mt-4">{known ? tr("court.none") : tr("court.import")}</p>}
          <ul className="mt-3">{list.slice(0, limit).map((i, k) => { const c = d.clips[i]; return <li key={i} className="flex items-center justify-between gap-3 border-t border-line py-2.5"><span className="min-w-0 text-[15px] leading-snug"><i className="mr-2 inline-block size-2.5 rounded-full" style={{ background: tone(d, i) }} />{c.victimName}<span className="block text-[13px] text-mut">{c.opponent}, {day(c.date)}, {quarterShort(c.quarter)} <span className="num">{c.clock}</span></span></span><button className="btn shrink-0 px-3 text-[13px]" onClick={() => open(list, k)} aria-label={`${tr(clipLabel(d, i))}, ${c.victimName}, ${day(c.date)}`}>{tr(clipLabel(d, i))}</button></li>; })}</ul>
          {list.length > limit && <button className="btn mt-3 w-full" onClick={() => setLimit(limit + 24)}>{tr("court.more", { n: Math.min(24, list.length - limit) })}</button>}
        </div>
      </div>
      <p className="note">{tr("court.note")}</p>
    </div>
  );
}
