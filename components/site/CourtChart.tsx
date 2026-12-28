"use client";
import { useReducedMotion } from "framer-motion";
import { Pause, Play, RotateCcw } from "lucide-react";
import { type CSSProperties, memo, type MouseEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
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
/** Tolérance d'un clic autour d'un point, en pixels : la perspective les aplatit, surtout sur téléphone */
const REACH = 14;

/** Un contre sur le parquet. `land` : secondes avant que le point se pose, après l'impact (mode progressif). */
const Dot = memo(function Dot({ i, land, onOpen }: { i: number; land: number | null; onOpen: (i: number) => void }) {
  const { tr, day, dist, quarter } = useI18n(), { d } = useDash(), c = d.clips[i], three = c.shotType === "3PT", color = tone(d, i);
  const tip = `${c.victimName}\n${tr("common.against", { team: c.opponent })}, ${day(c.date)}\n${quarter(c.quarter)}, ${c.clock}\n${c.estimated === "place" ? "" : `${tr("court.shotFrom", { d: dist(metres(c.x!, c.y!)) })}\n`}${c.estimated ? tr("court.estimated") : ""}`.trim();
  return <circle className={`pt ${land == null ? "" : "land"}`} cx={c.x!} cy={c.y!} r={three ? 6 : 5} fill={color} fillOpacity={c.estimated ? 0.4 : three ? 1 : 0.8} style={{ ...(c.estimated && { stroke: color, strokeWidth: 1.5 }), ...(land != null && { animationDelay: `${land}s` }) }} onClick={() => onOpen(i)} data-tip={tip} />;
});

/**
 * Demi-terrain en vue isométrique, frise chronologique et répartition par zone. `list` : contres filtrés, du plus récent au plus ancien.
 * `playing` : null tant que le visiteur n'a rien choisi ; la lecture part alors seule, sauf s'il a demandé moins d'animations.
 */
export function CourtChart({ list, playing, setPlaying }: { list: number[]; playing: boolean | null; setPlaying: (p: boolean) => void }) {
  const { tr, pct, num, day, quarterShort } = useI18n(), { d, season, open } = useDash(), still = useReducedMotion();
  const [mode, setMode] = useState<"pts" | "hex">("pts"), [view, setView] = useState<"steps" | "all">("steps"), [speed, setSpeed] = useState<Speed>(1);
  // n : contres affichés ; from : reprise de la lecture, avant laquelle aucune animation n'est rejouée. Un autre filtre repart du premier contre.
  const [mark, setMark] = useState({ list, n: 1, from: 1 }), total = list.length, { n, from } = mark.list === list ? mark : { n: 1, from: 1 }, at = Math.min(n, total);
  const floor = useRef<SVGGElement>(null), svg = useRef<SVGSVGElement>(null), [seen, setSeen] = useState(false), [begun, setBegun] = useState(false);
  const go = (to: number) => setMark({ list, n: to, from: to });

  // blocks et clips sont rangés par date, quart-temps puis chrono : la position + 1 est le numéro du contre en carrière.
  const order = useMemo(() => [...list].sort((a, b) => a - b), [list]), steps = view === "steps" && total > 0, ended = at >= total;
  // La lecture avance seulement quand le terrain est à l'écran, dans un onglet visible.
  useEffect(() => {
    let inside = false;
    const update = () => { const on = inside && !document.hidden; setSeen(on); if (on) setBegun(true); };
    const o = new IntersectionObserver(([e]) => { inside = e.isIntersecting; update(); }, { threshold: 0.35 });
    o.observe(svg.current!);
    document.addEventListener("visibilitychange", update);
    return () => { o.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, []);
  const running = (playing ?? !still) && steps && !ended;
  useEffect(() => {
    if (!running || !seen) return;
    const id = setTimeout(() => setMark({ list, n: at + 1, from }), STEP_MS / speed);
    return () => clearTimeout(id);
  }, [running, seen, list, at, from, speed]);

  const placed = useMemo(() => order.filter((i) => d.clips[i].x != null), [d, order]);
  // Tracé du plus récent au plus ancien, les 3 points par-dessus.
  const shown = useMemo(() => (steps ? order.slice(0, begun ? at : 0).filter((i) => d.clips[i].x != null) : [...placed]).reverse().sort((a, b) => +(d.clips[a].shotType === "3PT") - +(d.clips[b].shotType === "3PT")), [d, order, placed, steps, at, begun]);
  const hex = useMemo(() => (mode === "hex" ? hexbins(shown.map((i) => [d.clips[i].x!, d.clips[i].y!])) : []), [d, mode, shown]), most = Math.max(1, ...hex.map((h) => h.n));
  const shots = useMemo(() => placed.map((i) => ({ x: d.clips[i].x!, y: d.clips[i].y!, three: d.clips[i].shotType === "3PT" })), [d, placed]);
  const zones = useMemo(() => { const z = [0, 0, 0, 0]; for (const i of shown) z[d.blocks[i][5]!]++; return z; }, [d, shown]);
  const lost = total - placed.length, guess = placed.filter((i) => d.clips[i].estimated).length;
  const show = useCallback((i: number) => { setPlaying(false); open(list, list.indexOf(i)); }, [list, open, setPlaying]);

  const near = (e: MouseEvent) => {
    if (mode !== "pts" || (e.target as Element).classList.contains("pt")) return;
    const m = floor.current!.getScreenCTM()!, far = (i: number) => { const c = d.clips[i], p = new DOMPoint(c.x!, c.y!).matrixTransform(m); return Math.hypot(p.x - e.clientX, p.y - e.clientY); };
    const [best] = shown.map((i) => [far(i), i]).sort((a, b) => a[0] - b[0]);
    if (best?.[0] <= REACH) show(best[1]);
  };

  const { pace, together } = SPEEDS[speed], fresh = new Set(steps && begun ? order.slice(Math.max(from - 1, at - together, 0), at).filter((i) => d.clips[i].x != null) : []);
  const now = steps ? order[at - 1] : null, clip = now == null ? null : d.clips[now];
  const ticks = useMemo(() => (season !== "all" || order.length < 2 ? [] : d.seasons.flatMap((s) => { const k = order.findIndex((i) => d.clips[i].season === s.season); return k < 0 ? [] : [{ name: s.season, left: (k / (order.length - 1)) * 100 }]; })), [d, order, season]);
  const play = () => { if (running) return setPlaying(false); go(ended ? 1 : at); setPlaying(true); };
  const board = [isoPoint(-30, -12, 95), isoPoint(30, -12, 95), isoPoint(30, -12, 130), isoPoint(-30, -12, 130)], foot = isoPoint(0, -40), neck = isoPoint(0, -12, 100), rim = isoPoint(0, 0, 100);
  return (
    <div className="card bg-card! bg-none! p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented label={tr("court.view")} value={view} onChange={(v) => { setPlaying(v === "steps"); setView(v); }} options={[["steps", tr("court.progressive")], ["all", tr("court.showAll")]]} />
        <Segmented label={tr("court.display")} value={mode} onChange={setMode} options={[["pts", tr("court.dots")], ["hex", tr("court.density")]]} />
      </div>
      <svg ref={svg} viewBox={VIEW} onClick={near} className="mt-4 block w-full" role="group" aria-label={tr("court.aria")}>
        <g ref={floor} transform={`matrix(${ISO.join(" ")})`}>
          <path d="M-250 -52H250V298H-250Z" fill="#0c1015" />
          <path d={COURT} fill="none" stroke="#4A5666" strokeWidth="1.6" />
          <circle r="7.5" fill="none" stroke="#FF8200" strokeWidth="2.4" opacity=".35" />
          {mode === "pts" ? shown.map((i) => <Dot key={i} i={i} land={fresh.has(i) ? 0.75 * pace : null} onOpen={show} />)
            : hex.map((h) => <path key={`${h.x},${h.y}`} d={HEX} transform={`translate(${h.x.toFixed(1)} ${h.y.toFixed(1)})`} fill={ramp(most > 1 ? Math.log(h.n) / Math.log(most) : 1)} data-tip={`${tr("common.blocks", { n: h.n })}\n${tr("court.share", { p: pct((h.n / shown.length) * 100, 1) })}`} />)}
          {steps ? !still && <g pointerEvents="none" fill="none" aria-hidden="true">{[...fresh].map((i) => { const c = d.clips[i], three = c.shotType === "3PT"; return <Impact key={i} shot={{ x: c.x!, y: c.y!, three }} pace={pace} color={three ? ROSE : TEAL} shards />; })}</g> : <LiveShots shots={shots} />}
        </g>
        <g pointerEvents="none" fill="none" strokeLinejoin="round"><path d={`M${foot.join(" ")}L${foot[0]} ${neck[1] + 12}L${neck.join(" ")}`} stroke="#5C6B7D" strokeWidth="3" /><path d={`M${board.map((p) => p.join(" ")).join("L")}Z`} fill="#F8FAFC" fillOpacity=".14" stroke="#F8FAFC" strokeWidth="1.8" /><ellipse cx={rim[0]} cy={rim[1]} rx="7" ry="4" stroke="#FF8200" strokeWidth="2.6" /></g>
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
      {guess > 0 && <p className="note mt-4 flex gap-2"><i className="mt-1 size-2.5 shrink-0 rounded-full border-[1.5px] border-teal bg-teal/30" aria-hidden="true" />{tr("court.estimatedNote", { blocks: tr("common.blocks", { n: guess }) })}</p>}
      {lost > 0 && <p className="note mt-4">{tr("court.lost", { blocks: tr("common.blocks", { n: lost }) })}</p>}
    </div>
  );
}
