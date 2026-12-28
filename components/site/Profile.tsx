"use client";
import { motion } from "framer-motion";
import { useState } from "react";
import { fr, ord, sn, sum } from "@/lib/format";
import { blocksOf, detailed, quarters, span } from "@/lib/stats";
import { useDash } from "./context";
import { Bar, EASE, SeasonPicker, Segmented } from "./ui";

const STATS: [string, string, number, string][] = [["blk", "Contres", 1, ""], ["reb", "Rebonds", 1, ""], ["pts", "Points", 1, ""], ["fg", "Réussite au tir", 1, " %"], ["tp", "Réussite à 3 points", 1, " %"], ["stl", "Interceptions", 1, ""]];

export function Profile() {
  const { d, season } = useDash(), [rate, setRate] = useState<"n" | "r">("n");
  const years = Object.keys(d.percentiles).map(Number).filter((y) => y !== d.meta.saison), y = typeof season === "number" && d.percentiles[season] ? season : years.at(-1)!, P = d.percentiles[y];
  const can = season === "all" || !!d.minutesByQuarter[season], per36 = rate === "r" && can, ys = season === "all" ? Object.keys(d.minutesByQuarter).map(Number) : [season];
  const min = [0, 1, 2, 3].map((i) => sum(ys.map((s) => d.minutesByQuarter[s]?.[i] ?? 0))), raw = quarters(d, season);
  const q = per36 ? [0, 1, 2, 3].map((i) => (sum(ys.map((s) => quarters(d, s)[i])) / min[i]) * 36) : raw, mx = Math.max(...q);
  const known = season === "all" || detailed(d).includes(season), clutch = blocksOf(d, known ? season : "all").filter((i) => d.blocks[i][7]).length;
  return (
    <>
      <SeasonPicker />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="text-2xl font-medium">Le contre, son arme hors norme</h3>
          <p className="note mt-1 mb-5">Rang parmi les joueurs NBA qualifiés, {sn(y)}. Barre pleine : devant toute la ligue.</p>
          <div className="grid gap-4">{STATS.map(([k, l, dg, u]) => { const p = P[k]; return <div key={k}><div className="mb-1.5 flex items-baseline justify-between gap-3 text-[15px]"><span>{l}</span><span className="num"><span className="font-medium">{fr(p[0], dg)}{u}</span><span className="ml-3 text-[13px] text-mut">{ord(p[1])} / {p[3]}</span></span></div><Bar pct={p[2]} color={k === "blk" ? "#00B2A9" : "#7F8C99"} /></div>; })}</div>
        </div>
        <div className="card flex flex-col p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-2xl font-medium">Par quart-temps</h3><Segmented label="Mesure" value={per36 ? "r" : "n"} onChange={setRate} options={can ? [["n", "Total"], ["r", "Pour 36 min"]] : [["n", "Total"]]} /></div>
          <div className="mt-6 grid h-52 grid-cols-4 items-end gap-3 border-b border-dim">{q.map((v, i) => <div key={i} className="flex flex-col items-center"><span className="num mb-1.5 text-lg font-medium">{fr(v, per36 ? 2 : 0)}</span><motion.span className="block w-full max-w-20 rounded-t" initial={false} animate={{ height: (v / mx) * 160 }} transition={{ duration: 0.3, ease: EASE }} style={{ background: v === mx ? "#00B2A9" : "#5C6B7D" }} /></div>)}</div>
          <div className="num mt-2 grid grid-cols-4 gap-3 text-center text-[13px] text-mut">{["1er", "2e", "3e", "4e"].map((x) => <span key={x}>{x} QT</span>)}</div>
          <div className="mt-6 flex items-center gap-5 border-t border-line pt-5"><span className="big text-6xl text-orange">{clutch}</span><p className="text-[15px] leading-snug"><strong>contres dans le clutch</strong><br /><span className="note">5 dernières minutes ou prolongation, écart de 5 points au plus. {known && season !== "all" ? sn(season) : span(d)}.</span></p></div>
        </div>
      </div>
    </>
  );
}
