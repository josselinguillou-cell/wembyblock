"use client";
import { motion } from "framer-motion";
import { useState } from "react";
import { day, fr, sn, sum } from "@/lib/format";
import { gamesOf, quarters, ranking } from "@/lib/stats";
import { useDash } from "./context";
import { Profile } from "./Profile";
import { Race } from "./Race";
import { EASE, KV, SeasonPicker, Segmented, Title } from "./ui";

export function SeasonTab() {
  const [view, setView] = useState<"saisons" | "course" | "profil">("saisons");
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Title>{view === "saisons" ? "Saison par saison" : view === "course" ? "La course aux contres" : "Profil et quart-temps"}</Title>
        <Segmented label="Vue" value={view} onChange={setView} options={[["saisons", "Saisons"], ["course", "Face aux légendes"], ["profil", "Profil"]]} />
      </div>
      {view === "saisons" ? <Seasons /> : view === "course" ? <Race /> : <Profile />}
    </div>
  );
}

function Seasons() {
  const { d, season, setSeason } = useDash();
  const last = d.meta.saison, g = gamesOf(d, season), n = sum(g.map((x) => x[2])), best = Math.max(...g.map((x) => x[2])), v = ranking(d, season), q = quarters(d, season), top = v.filter((x) => x.n === v[0].n);
  const chart = (title: string, f: (s: (typeof d.seasons)[number]) => number, digits: number, h: number, color: string) => {
    const mx = Math.max(...d.seasons.map(f));
    return (
      <div>
        <h3 className="mb-3 text-sm font-medium tracking-wide text-mut">{title}</h3>
        <div className="grid grid-cols-4 items-end gap-3 border-b border-dim">
          {d.seasons.map((s) => (
            <button key={s.annee} aria-pressed={season === s.annee} onClick={() => setSeason(season === s.annee ? "all" : s.annee)} style={{ height: h + 44 }} className={`flex flex-col items-center justify-end transition-opacity duration-200 ${season === "all" || season === s.annee ? "" : "opacity-35"}`} data-tip={`${sn(s.annee)}${s.annee === last ? " (en cours)" : ""}\n${s.contres} contres en ${s.matchs} matchs\n${fr(s.contres / s.matchs, 2)} par match`}>
              <span className="num mb-1.5 text-lg font-medium sm:text-xl">{fr(f(s), digits)}</span>
              <motion.span className="block w-full max-w-20 origin-bottom rounded-t" style={{ height: (f(s) / mx) * h, background: s.annee === last ? `repeating-linear-gradient(135deg, ${color} 0 5px, ${color}aa 5px 10px)` : color }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.35, ease: EASE }} />
            </button>
          ))}
        </div>
        <div className="num mt-2 grid grid-cols-4 gap-3 text-center text-xs text-mut sm:text-[13px]">{d.seasons.map((s) => <span key={s.annee}>{sn(s.annee)}</span>)}</div>
      </div>
    );
  };
  return (
    <>
      <SeasonPicker />
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="card grid gap-7 p-5">{chart("Total de contres", (s) => s.contres, 0, 170, "#00B2A9")}{chart("Contres par match", (s) => s.contres / s.matchs, 2, 84, "#C4CED4")}</div>
        <div className="card p-5">
          <h3 className="text-2xl font-medium">{season === "all" ? "Toute la carrière" : `Saison ${sn(season)}`}</h3>
          <p className="note mt-1 mb-4">{season === last ? `En cours, après le match du ${day(g.at(-1)![0])}.` : "Saison régulière."}</p>
          <KV rows={[["Contres", fr(n)], ["Matchs joués", g.length], ["Moyenne", fr(n / g.length, 2)], ["Meilleur match", <span key="r" className="text-orange">{best} contre {g.filter((x) => x[2] === best).map((x) => x[1]).join(", ")}</span>], ["Matchs à 5 contres ou plus", g.filter((x) => x[2] >= 5).length], ["Matchs sans contre", g.filter((x) => !x[2]).length], ["Adversaires contrés", v.length], ["Plus contré", <span key="p" className="font-sans">{top.length > 3 ? `${top.length} joueurs, ${v[0].n} fois` : `${top.map((x) => x.v.nom).join(", ")} (${v[0].n})`}</span>], ["Au 4e quart-temps", `${fr((q[3] / sum(q)) * 100)} %`]]} />
        </div>
      </div>
      <Strip />
      <Wingspan />
    </>
  );
}

/** Une barre par match */
function Strip() {
  const { d, season } = useDash(), g = gamesOf(d, season), mx = Math.max(...g.map((x) => x[2]));
  return (
    <figure className="card p-5">
      <figcaption className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h3 className="text-xl font-medium">Match par match</h3><span className="note">Une barre par match. En orange, 8 contres ou plus.</span></figcaption>
      <div className="flex h-36 items-end gap-px sm:gap-0.5" role="img" aria-label={`Contres dans chacun des ${g.length} matchs`}>
        {g.map((x, i) => (
          <span key={x[0]} className={`flex h-full min-w-0 flex-1 items-end hover:bg-line ${i && g[i - 1][3] !== x[3] ? "ml-1.5 sm:ml-3" : ""}`} data-tip={`${x[2]} ${x[2] > 1 ? "contres" : "contre"}\nContre ${d.teams[x[1]]}\n${day(x[0])}`}>
            <span className="w-full rounded-t-[1px]" style={{ height: x[2] ? `${(x[2] / mx) * 100}%` : 2, background: x[2] >= 8 ? "#FF8200" : x[2] >= 5 ? "#00B2A9" : "#5C6B7D" }} />
          </span>
        ))}
      </div>
    </figure>
  );
}

/** Envergure et largeur de la raquette, à la même échelle : 100 unités = 1 m */
function Wingspan() {
  const LANE = 488, SPAN = 244, c = LANE / 2, view = { once: true, amount: 0.4 } as const;
  return (
    <figure className="card grid items-center gap-6 p-5 lg:grid-cols-[1fr_1.5fr] lg:p-8">
      <figcaption>
        <h3 className="text-3xl font-semibold">La moitié de la raquette, bras ouverts</h3>
        <p className="note mt-3">Son envergure couvre 2,44 m. La raquette NBA mesure 4,88 m de large : sans bouger, il en ferme la moitié.</p>
      </figcaption>
      <svg viewBox="-14 -14 516 306" className="w-full" role="img" aria-label="Envergure de 2,44 m devant une raquette de 4,88 m">
        <rect x="0" y="0" width={LANE} height="236" fill="#00B2A9" fillOpacity=".08" stroke="#3B4555" strokeWidth="2" />
        <motion.rect x={c - SPAN / 2} y="0" width={SPAN} height="236" fill="#00B2A9" fillOpacity=".18" initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={view} transition={{ duration: 0.35, ease: EASE }} />
        <g fill="none" stroke="#F8FAFC" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round"><path d={`M${c} 78V146M${c} 146L${c - 24} 226M${c} 146L${c + 24} 226`} /></g>
        <circle cx={c} cy="38" r="15" fill="#F8FAFC" />
        <motion.path d={`M${c - SPAN / 2 + 6} 76H${c + SPAN / 2 - 6}`} stroke="#00B2A9" strokeWidth="12" strokeLinecap="round" initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={view} transition={{ duration: 0.35, ease: EASE }} />
        <g className="num" fontSize="17" textAnchor="middle"><text x={c} y="110" dx="66" fill="#F8FAFC">2,44 m</text><path d={`M0 256H${LANE}M0 249v14M${LANE} 249v14`} stroke="#98A4B3" strokeWidth="1.5" /><text x={c} y="284" fill="#98A4B3">4,88 m</text></g>
      </svg>
    </figure>
  );
}
