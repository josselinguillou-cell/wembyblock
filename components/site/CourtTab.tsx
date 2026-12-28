"use client";
import { Box, Play } from "lucide-react";
import { useMemo, useState } from "react";
import { COURT, HEX, hexbins, ISO, isoPoint, ramp, VIEW } from "@/lib/court";
import { day, fr, metres, pl, quarter, sn } from "@/lib/format";
import { blocksOf, clipLabel, detailed, span, tone } from "@/lib/stats";
import { useDash } from "./context";
import { Bar, Chip, SeasonPicker, Segmented, Select, Title } from "./ui";

const COLORS = ["#00B2A9", "#00B2A9", "#C4CED4", "#EF426F"];

export function CourtTab() {
  const { d, season, open, config } = useDash(), [three, setThree] = useState(false), [clutch, setClutch] = useState(false), [video, setVideo] = useState(false), [opp, setOpp] = useState(""), [mode, setMode] = useState<"pts" | "hex">("pts"), [iso, setIso] = useState(false), [limit, setLimit] = useState(12);
  const list = useMemo(() => blocksOf(d, season).filter((i) => { const c = d.clips[i]; return (!three || c.shotType === "3PT") && (!clutch || d.blocks[i][7]) && (!video || c.youtubeId) && (!opp || c.opponent === opp); }).reverse(), [d, season, three, clutch, video, opp]);
  const placed = useMemo(() => list.filter((i) => d.clips[i].x != null).sort((a, b) => +(d.clips[a].shotType === "3PT") - +(d.clips[b].shotType === "3PT")), [d, list]);
  const hex = useMemo(() => (mode === "hex" ? hexbins(placed.map((i) => [d.clips[i].x!, d.clips[i].y!])) : []), [d, mode, placed]), most = Math.max(1, ...hex.map((h) => h.n));
  const zones = useMemo(() => { const z = [0, 0, 0, 0]; for (const i of placed) z[d.blocks[i][5]!]++; return z; }, [d, placed]);
  const teams = useMemo(() => [...new Set(d.clips.map((c) => c.opponent))].map((t): [string, string] => [t, d.teams[t]]).sort((a, b) => a[1].localeCompare(b[1])), [d]);
  const known = season === "all" || detailed(d).includes(season), timed = list.findIndex((i) => d.clips[i].startTime != null), lost = list.length - placed.length;
  const board = [isoPoint(-30, -12, 95), isoPoint(30, -12, 95), isoPoint(30, -12, 130), isoPoint(-30, -12, 130)], foot = isoPoint(0, -40), neck = isoPoint(0, -12, 100), rim = isoPoint(0, 0, 100);
  return (
    <div className="grid gap-5">
      <Title sub={known ? `${season === "all" ? span(d) : sn(season)}, saison régulière. Touchez un point pour ouvrir le contre.` : undefined}>{known ? pl(list.length, "contre") : `${sn(season as number)} : détail à importer`}</Title>
      <div className="flex flex-wrap gap-2.5"><SeasonPicker /><Chip on={three} onClick={() => setThree(!three)}>3 points</Chip><Chip on={clutch} onClick={() => setClutch(!clutch)}>Clutch</Chip><Chip on={video} onClick={() => setVideo(!video)}>Avec vidéo</Chip><div className="w-full sm:w-60"><Select label="Adversaire" value={opp} onChange={setOpp} options={[["", "Tous les adversaires"], ...teams]} /></div></div>
      <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><Segmented label="Affichage" value={mode} onChange={setMode} options={[["pts", "Points"], ["hex", "Densité"]]} /><button aria-pressed={iso} className={`btn ${iso ? "border-ink! bg-ink text-bg" : ""}`} onClick={() => setIso(!iso)}><Box size={17} aria-hidden="true" />Vue isométrique</button></div>
          <svg viewBox={VIEW} className="mt-4 block w-full" role="group" aria-label="Demi-terrain : position des tirs contrés">
            <g style={{ transform: iso ? `matrix(${ISO.join(",")})` : "matrix(1,0,0,1,0,0)", transition: "transform .35s var(--ease-out)" }}>
              <path d="M-250 -52H250V298H-250Z" fill={iso ? "#0c1015" : "none"} />
              <path d={COURT} fill="none" stroke="#4A5666" strokeWidth="1.6" />
              <circle r="7.5" fill="none" stroke="#FF8200" strokeWidth="2.4" opacity={iso ? 0.35 : 1} />
              {mode === "pts" ? placed.map((i) => { const c = d.clips[i]; return <circle key={i} className="pt" cx={c.x!} cy={c.y!} r={c.shotType === "3PT" ? 6 : 5} fill={tone(d, i)} fillOpacity={c.shotType === "3PT" ? 1 : 0.8} onClick={() => open(list, list.indexOf(i))} data-tip={`${c.victimName}\nContre ${c.opponent}, ${day(c.date)}\n${quarter(c.quarter)}, ${c.clock}\nTir à ${fr(metres(c.x!, c.y!), 1)} m du panier`} />; })
                : hex.map((h) => <path key={`${h.x},${h.y}`} d={HEX} transform={`translate(${h.x.toFixed(1)} ${h.y.toFixed(1)})`} fill={ramp(most > 1 ? Math.log(h.n) / Math.log(most) : 1)} data-tip={`${pl(h.n, "contre")}\n${fr((h.n / placed.length) * 100, 1)} % du total`} />)}
            </g>
            <g pointerEvents="none" fill="none" strokeLinejoin="round" style={{ opacity: iso ? 1 : 0, transition: "opacity .25s" }}><path d={`M${foot.join(" ")}L${foot[0]} ${neck[1] + 12}L${neck.join(" ")}`} stroke="#5C6B7D" strokeWidth="3" /><path d={`M${board.map((p) => p.join(" ")).join("L")}Z`} fill="#F8FAFC" fillOpacity=".14" stroke="#F8FAFC" strokeWidth="1.8" /><ellipse cx={rim[0]} cy={rim[1]} rx="7" ry="4" stroke="#FF8200" strokeWidth="2.6" /></g>
          </svg>
          <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">{d.zones.map((z, i) => <div key={z}><p className="text-[13px] text-mut">{z}</p><p className="num mb-1.5 text-lg font-medium">{fr(placed.length ? (zones[i] / placed.length) * 100 : 0)} %</p><Bar pct={placed.length ? (zones[i] / placed.length) * 100 : 0} color={COLORS[i]} /></div>)}</div>
          {lost > 0 && <p className="note mt-4">{pl(lost, "contre")} sans position enregistrée par la NBA : à retrouver dans la liste.</p>}
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between gap-3"><h3 className="text-2xl font-medium">Vidéothèque</h3>{list.length > 0 && <button className="btn btn-on" onClick={() => open(list, Math.max(0, timed))}>{config.iframe && timed >= 0 ? <><Play size={16} aria-hidden="true" />Tout lire</> : "Parcourir"}</button>}</div>
          {!list.length && <p className="note mt-4">{known ? "Aucun contre ne correspond à ces filtres." : "Lancez le robot Python pour ajouter les contres de cette saison."}</p>}
          <ul className="mt-3">{list.slice(0, limit).map((i, k) => { const c = d.clips[i]; return <li key={i} className="flex items-center justify-between gap-3 border-t border-line py-2.5"><span className="min-w-0 text-[15px] leading-snug"><i className="mr-2 inline-block size-2.5 rounded-full" style={{ background: tone(d, i) }} />{c.victimName}<span className="block text-[13px] text-mut">{c.opponent}, {day(c.date)}, {c.quarter > 4 ? "prol." : `${c.quarter}e QT`.replace("1e", "1er")} <span className="num">{c.clock}</span></span></span><button className="btn shrink-0 px-3 text-[13px]" onClick={() => open(list, k)} aria-label={`${clipLabel(c)} : ${c.victimName}, ${day(c.date)}`}>{clipLabel(c)}</button></li>; })}</ul>
          {list.length > limit && <button className="btn mt-3 w-full" onClick={() => setLimit(limit + 24)}>Afficher {Math.min(24, list.length - limit)} contres de plus</button>}
        </div>
      </div>
      <p className="note">Vidéos : résumés officiels publiés sur YouTube, disponibles selon votre pays. La carte situe le départ du tir contré, pas la position de Wembanyama. Clutch : 5 dernières minutes ou prolongation, écart de 5 points au plus.</p>
    </div>
  );
}
