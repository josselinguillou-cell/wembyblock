"use client";
import { motion } from "framer-motion";
import { useState } from "react";
import { sn, sum } from "@/lib/format";
import { blocksOf, detailed, quarters, span } from "@/lib/stats";
import { useDash } from "./context";
import { useI18n } from "./i18n";
import { Bar, EASE, KV, SeasonPicker, Segmented } from "./ui";

const STATS = ["blk", "reb", "pts", "fg", "tp", "stl"] as const;
/** Défense en sarcelle, rebond en rose, attaque en orange */
const COLOR = { blk: "#00B2A9", stl: "#00B2A9", reb: "#EF426F", pts: "#FF8200", fg: "#FF8200", tp: "#FF8200" };

export function Profile() {
  const { tr, num, pct, ord, quarterShort } = useI18n(), { d, season } = useDash(), [rate, setRate] = useState<"n" | "r">("n");
  const years = Object.keys(d.percentiles).map(Number).filter((y) => y !== d.meta.saison), y = typeof season === "number" && d.percentiles[season] ? season : years.at(-1)!, P = d.percentiles[y];
  // Saison en cours sans rangs importés : ses propres moyennes, jamais celles d'une autre saison.
  const own = typeof season === "number" && !d.percentiles[season] ? d.seasons.find((s) => s.annee === season) : undefined;
  const mean = own && { blk: own.contres / own.matchs, reb: own.reb, pts: own.pts, fg: own.fg, tp: own.tp, stl: own.int };
  const can = season === "all" || !!d.minutesByQuarter[season], per36 = rate === "r" && can, ys = season === "all" ? Object.keys(d.minutesByQuarter).map(Number) : [season];
  const min = [0, 1, 2, 3].map((i) => sum(ys.map((s) => d.minutesByQuarter[s]?.[i] ?? 0))), raw = quarters(d, season);
  const q = per36 ? [0, 1, 2, 3].map((i) => (sum(ys.map((s) => quarters(d, s)[i])) / min[i]) * 36) : raw, mx = Math.max(...q);
  const known = season === "all" || detailed(d).includes(season), clutch = blocksOf(d, season).filter((i) => d.blocks[i][7]).length;
  return (
    <>
      <SeasonPicker />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="text-2xl font-medium">{tr("profile.title")}</h3>
          <p className="note mt-1 mb-5">{own ? tr("profile.noRank", { s: own.season }) : tr("profile.note", { s: sn(y) })}</p>
          <div className="grid gap-4">{mean ? <KV rows={STATS.map((k) => [tr(`profile.${k}`), k === "fg" || k === "tp" ? pct(mean[k], 1) : num(mean[k], k === "blk" ? 2 : 1)])} /> : STATS.map((k) => { const p = P[k]; return <div key={k}><div className="mb-1.5 flex items-baseline justify-between gap-3 text-[15px]"><span>{tr(`profile.${k}`)}</span><span className="num"><span className="font-medium">{k === "fg" || k === "tp" ? pct(p[0], 1) : num(p[0], 1)}</span><span className="ml-3 text-[13px] text-mut">{ord(p[1])} / {p[3]}</span></span></div><Bar pct={p[2]} color={COLOR[k]} /></div>; })}</div>
        </div>
        <div className="card flex flex-col p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-2xl font-medium">{tr("profile.quarters")}</h3><Segmented label={tr("profile.measure")} value={per36 ? "r" : "n"} onChange={setRate} options={can ? [["n", tr("profile.total")], ["r", tr("profile.per36")]] : [["n", tr("profile.total")]]} /></div>
          <div className="mt-6 grid h-52 grid-cols-4 items-end gap-3 border-b border-dim">{q.map((v, i) => <div key={i} className="flex flex-col items-center"><span className="num mb-1.5 text-lg font-medium">{num(v, per36 ? 2 : 0)}</span><motion.span className="block w-full max-w-20 rounded-t" initial={false} animate={{ height: (v / mx) * 160 }} transition={{ duration: 0.3, ease: EASE }} style={{ background: v === mx ? "#00B2A9" : "#5C6B7D" }} /></div>)}</div>
          <div className="num mt-2 grid grid-cols-4 gap-3 text-center text-[13px] text-mut">{[1, 2, 3, 4].map((x) => <span key={x}>{quarterShort(x)}</span>)}</div>
          <div className="mt-6 flex items-center gap-5 border-t border-line pt-5">{known && <span className="big text-6xl text-orange">{clutch}</span>}<p className="text-[15px] leading-snug"><strong>{tr("profile.clutch")}</strong><br /><span className="note">{known ? tr("profile.clutchNote", { s: season === "all" ? tr("common.span", span(d)) : sn(season) }) : tr("profile.clutchNone", { s: sn(season) })}</span></p></div>
        </div>
      </div>
    </>
  );
}
