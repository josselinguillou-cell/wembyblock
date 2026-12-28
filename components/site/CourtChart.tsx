"use client";
import { useReducedMotion } from "framer-motion";
import { Box, Pause, Play, RotateCcw } from "lucide-react";
import { type CSSProperties, memo, useCallback, useEffect, useMemo, useState } from "react";
import { COURT, HEX, hexbins, ISO, isoPoint, ramp, VIEW } from "@/lib/court";
import { metres } from "@/lib/format";
import { tone } from "@/lib/stats";
import { useDash } from "./context";
import { useI18n } from "./i18n";
import { Impact, LiveShots, ROSE, TEAL } from "./LiveShots";
import { Action, Bar, Segmented } from "./ui";

const COLORS = ["#00B2A9", "#00B2A9", "#C4CED4", "#EF426F"];
/** Pour chaque vitesse : durée relative d'une animation, et nombre d'animations menées de front */
const SPEEDS = { 1: { pace: 1, together: 2 }, 3: { pace: 0.6, together: 4 }, 10: { pace: 0.35, together: 7 } } as const;
type Speed = keyof typeof SPEEDS;
const STEP_MS = 1000;

/** Un contre sur le parquet. `trace` : marque discrète du mode progressif ; `land` : secondes avant qu'elle se pose. */
const Dot = memo(function Dot({ i, trace, now, land, onOpen }: { i: number; trace: boolean; now: boolean; land: number | null; onOpen: (i: number) => void }) {
  const { tr, day, dist, quarter } = useI18n(), { d } = useDash(), c = d.clips[i], three = c.shotType === "3PT", color = tone(d, i);
  const tip = `${c.victimName}\n${tr("common.against", { team: c.opponent })}, ${day(c.date)}\n${quarter(c.quarter)}, ${c.clock}\n${c.estimated === "place" ? "" : `${tr("court.shotFrom", { d: dist(metres(c.x!, c.y!)) })}\n`}${c.estimated ? tr("court.estimated") : ""}`.trim();
  const common = { cx: c.x!, cy: c.y!, onClick: () => onOpen(i), "data-tip": tip };
  if (!trace) return <circle className="pt" {...common} r={three ? 6 : 5} fill={color} fillOpacity={c.estimated ? 0.4 : three ? 1 : 0.8} style={c.estimated && { stroke: color, strokeWidth: 1.5 }} />;
  return (
    <g className={`trace ${now ? "now" : ""}`} {...common}>
      {/* Zone de clic plus large que la marque */}
      <circle cx={c.x!} cy={c.y!} r="8" fill="transparent" />
      <circle className={`mark ${land == null ? "" : "land"}`} cx={c.x!} cy={c.y!} r={three ? 4 : 3.4} fill={color} style={land == null ? undefined : { animationDelay: `${land}s` }} />
    </g>
  );
});

/** Demi-terrain, frise chronologique et répartition par zone. `list` : contres filtrés, du plus récent au plus ancien. */
export function CourtChart({ list }: { list: number[] }) {
  const { tr, pct, num, day, quarterShort } = useI18n(), { d, season, open } = useDash(), still = useReducedMotion();
  const [mode, setMode] = useState<"pts" | "hex">("pts"), [iso, setIso] = useState(false), [view, setView] = useState<"steps" | "all">("steps"), [playing, setPlaying] = useState(false), [speed, setSpeed] = useState<Speed>(1);
  // n : contres affichés ; from : reprise de la lecture, avant laquelle aucune animation n'est rejouée. Un autre filtre repart du premier contre.
  const [mark, setMark] = useState({ list, n: 1, from: 1 }), total = list.length, { n, from } = mark.list === list ? mark : { n: 1, from: 1 }, at = Math.min(n, total);
  const go = (to: number) => setMark({ list, n: to, from: to });

  // blocks et clips sont rangés par date, quart-temps puis chrono : la position + 1 est le numéro du contre en carrière.
  const order = useMemo(() => [...list].sort((a, b) => a - b), [list]), steps = view === "steps" && total > 0, ended = at >= total;
  useEffect(() => {
    if (!playing || !steps || ended) return;
    const id = setTimeout(() => { setMark({ list, n: at + 1, from }); if (at + 1 >= total) setPlaying(false); }, STEP_MS / speed);
    return () => clearTimeout(id);
  }, [playing, steps, ended, list, at, from, total, speed]);
  const running = playing && steps && !ended;

  const placed = useMemo(() => order.filter((i) => d.clips[i].x != null), [d, order]);
  const shown = useMemo(() => (steps ? order.slice(0, at).filter((i) => d.clips[i].x != null) : [...placed].sort((a, b) => +(d.clips[a].shotType === "3PT") - +(d.clips[b].shotType === "3PT"))), [d, order, placed, steps, at]);
  const hex = useMemo(() => (mode === "hex" ? hexbins(shown.map((i) => [d.clips[i].x!, d.clips[i].y!])) : []), [d, mode, shown]), most = Math.max(1, ...hex.map((h) => h.n));
  const shots = useMemo(() => placed.map((i) => ({ x: d.clips[i].x!, y: d.clips[i].y!, three: d.clips[i].shotType === "3PT" })), [d, placed]);
  const zones = useMemo(() => { const z = [0, 0, 0, 0]; for (const i of shown) z[d.blocks[i][5]!]++; return z; }, [d, shown]);
  const lost = total - placed.length, guess = placed.filter((i) => d.clips[i].estimated).length;
  const show = useCallback((i: number) => { setPlaying(false); open(list, list.indexOf(i)); }, [list, open]);

  const { pace, together } = SPEEDS[speed], fresh = new Set(steps ? order.slice(Math.max(from - 1, at - together, 0), at).filter((i) => d.clips[i].x != null) : []);
  const now = steps ? order[at - 1] : null, clip = now == null ? null : d.clips[now];
  const ticks = useMemo(() => (season !== "all" || order.length < 2 ? [] : d.seasons.flatMap((s) => { const k = order.findIndex((i) => d.clips[i].season === s.season); return k < 0 ? [] : [{ name: s.season, left: (k / (order.length - 1)) * 100 }]; })), [d, order, season]);
  const play = () => { if (running) return setPlaying(false); go(ended ? 1 : at); setPlaying(true); };
  const board = [isoPoint(-30, -12, 95), isoPoint(30, -12, 95), isoPoint(30, -12, 130), isoPoint(-30, -12, 130)], foot = isoPoint(0, -40), neck = isoPoint(0, -12, 100), rim = isoPoint(0, 0, 100);
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented label={tr("court.view")} value={view} onChange={(v) => { setPlaying(false); setView(v); }} options={[["steps", tr("court.progressive")], ["all", tr("court.showAll")]]} />
        <Segmented label={tr("court.display")} value={mode} onChange={setMode} options={[["pts", tr("court.dots")], ["hex", tr("court.density")]]} />
        <button aria-pressed={iso} className={`btn sm:ml-auto ${iso ? "border-ink! bg-ink text-bg" : ""}`} onClick={() => setIso(!iso)}><Box size={17} aria-hidden="true" />{tr("court.iso")}</button>
      </div>
      <svg viewBox={VIEW} className="mt-4 block w-full" role="group" aria-label={tr("court.aria")}>
        <g style={{ transform: iso ? `matrix(${ISO.join(",")})` : "matrix(1,0,0,1,0,0)", transition: "transform .35s var(--ease-out)" }}>
          <path d="M-250 -52H250V298H-250Z" fill={iso ? "#0c1015" : "none"} />
          <path d="M-80 -52H80V138H-80Z" fill="#00B2A9" fillOpacity=".09" />
          <path d={COURT} fill="none" stroke="#4A5666" strokeWidth="1.6" />
          <circle r="7.5" fill="none" stroke="#FF8200" strokeWidth="2.4" opacity={iso ? 0.35 : 1} />
          {mode === "pts" ? shown.map((i) => <Dot key={i} i={i} trace={steps} now={i === now} land={fresh.has(i) ? 0.75 * pace : null} onOpen={show} />)
            : hex.map((h) => <path key={`${h.x},${h.y}`} d={HEX} transform={`translate(${h.x.toFixed(1)} ${h.y.toFixed(1)})`} fill={ramp(most > 1 ? Math.log(h.n) / Math.log(most) : 1)} data-tip={`${tr("common.blocks", { n: h.n })}\n${tr("court.share", { p: pct((h.n / shown.length) * 100, 1) })}`} />)}
          {steps ? !still && <g pointerEvents="none" fill="none" aria-hidden="true">{[...fresh].map((i) => { const c = d.clips[i], three = c.shotType === "3PT"; return <Impact key={i} shot={{ x: c.x!, y: c.y!, three }} pace={pace} color={three ? ROSE : TEAL} shards />; })}</g> : <LiveShots shots={shots} />}
        </g>
        <g pointerEvents="none" fill="none" strokeLinejoin="round" style={{ opacity: iso ? 1 : 0, transition: "opacity .25s" }}><path d={`M${foot.join(" ")}L${foot[0]} ${neck[1] + 12}L${neck.join(" ")}`} stroke="#5C6B7D" strokeWidth="3" /><path d={`M${board.map((p) => p.join(" ")).join("L")}Z`} fill="#F8FAFC" fillOpacity=".14" stroke="#F8FAFC" strokeWidth="1.8" /><ellipse cx={rim[0]} cy={rim[1]} rx="7" ry="4" stroke="#FF8200" strokeWidth="2.6" /></g>
      </svg>

      {clip && now != null && (
        <section className="mt-4 border-t border-line pt-4" aria-label={tr("court.timeline")}>
          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="big text-2xl sm:text-3xl">{tr("court.nth", { n: num(now + 1) })}</p>
              <p className="mt-1.5 truncate text-[15px]">{day(clip.date)}, {d.teams[clip.opponent]}</p>
              <p className="truncate text-[13px] text-mut"><i className="mr-1.5 inline-block size-2 rounded-full" style={{ background: tone(d, now) }} />{clip.victimName}, {quarterShort(clip.quarter)} <span className="num">{clip.clock}</span>{clip.x == null && ` (${tr("court.noPlace")})`}</p>
            </div>
            <p className="num shrink-0 text-sm text-mut"><span className="text-ink">{num(at)}</span> / {num(total)}</p>
          </div>
          <input type="range" min="1" max={total} value={at} disabled={total < 2} className="mt-1 block" style={{ "--v": `${total > 1 ? ((at - 1) / (total - 1)) * 100 : 100}%` } as CSSProperties} aria-label={tr("court.timeline")} aria-valuetext={`${tr("court.nth", { n: num(now + 1) })}, ${day(clip.date)}, ${d.teams[clip.opponent]}`} onChange={(e) => { setPlaying(false); go(+e.target.value); }} />
          {ticks.length > 1 ? <div className="num relative h-5 text-[11px] text-mut sm:text-xs" aria-hidden="true">{ticks.map((t) => <span key={t.name} className="absolute whitespace-nowrap border-l border-dim pl-1" style={{ left: `${t.left}%` }}>{t.name}</span>)}</div>
            : <div className="flex justify-between text-xs text-mut" aria-hidden="true"><span>{day(d.clips[order[0]].date)}</span><span>{day(d.clips[order[total - 1]].date)}</span></div>}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Action className="btn-on" onClick={play} disabled={total < 2}>{running ? <Pause size={17} aria-hidden="true" /> : ended ? <RotateCcw size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}{tr(running ? "court.pause" : ended ? "court.replay" : "court.play")}</Action>
            <Segmented<Speed> label={tr("court.speed")} value={speed} onChange={(v) => { setMark({ list, n: at, from: at }); setSpeed(v); }} options={[[1, "1x"], [3, "3x"], [10, "10x"]]} />
          </div>
        </section>
      )}

      <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">{([0, 1, 2, 3] as const).map((i) => { const share = shown.length ? (zones[i] / shown.length) * 100 : 0; return <div key={i}><p className="text-[13px] text-mut">{tr(`zones.${i}`)}</p><p className="num mb-1.5 text-lg font-medium">{pct(share)}</p><Bar pct={share} color={COLORS[i]} /></div>; })}</div>
      {guess > 0 && <p className="note mt-4 flex gap-2">{!steps && <i className="mt-1 size-2.5 shrink-0 rounded-full border-[1.5px] border-teal bg-teal/30" aria-hidden="true" />}{tr("court.estimatedNote", { blocks: tr("common.blocks", { n: guess }) })}</p>}
      {lost > 0 && <p className="note mt-4">{tr("court.lost", { blocks: tr("common.blocks", { n: lost }) })}</p>}
    </div>
  );
}
