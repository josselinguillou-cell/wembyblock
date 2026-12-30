"use client";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { sn, sum } from "@/lib/format";
import { playoffs } from "@/lib/playoffs";
import { gamesOf, quarters, ranking } from "@/lib/stats";
import { useDash } from "./context";
import { useI18n } from "./i18n";
import { Playoffs, PlayoffsTitle } from "./Playoffs";
import { Profile } from "./Profile";
import { Race } from "./Race";
import { EASE, KV, SeasonPicker, Segmented, Title } from "./ui";

export function SeasonTab() {
  const { tr } = useI18n(), [view, setView] = useState<"saisons" | "playoffs" | "course" | "profil">("saisons");
  useEffect(() => { if (location.hash !== "#playoffs") return; setView("playoffs"); scrollTo({ top: 0, behavior: "instant" }); }, []);
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Title sub={view === "playoffs" && <PlayoffsTitle />}>{view === "saisons" ? tr("season.title") : view === "playoffs" ? tr("playoffs.title", { y: String(playoffs.season + 1) }) : view === "course" ? tr("season.raceTitle") : tr("season.profileTitle")}</Title>
        <Segmented label={tr("common.view")} value={view} onChange={setView} options={[["saisons", tr("season.tabSeasons")], ["playoffs", tr("season.tabPlayoffs")], ["course", tr("season.tabRace")], ["profil", tr("season.tabProfile")]]} />
      </div>
      {view === "saisons" ? <Seasons /> : view === "playoffs" ? <Playoffs /> : view === "course" ? <Race /> : <Profile />}
    </div>
  );
}

function Seasons() {
  const { d, season, setSeason } = useDash(), { tr, num, pct, day } = useI18n();
  const last = d.meta.saison, g = gamesOf(d, season), n = sum(g.map((x) => x[2])), best = Math.max(...g.map((x) => x[2])), v = ranking(d, season), q = quarters(d, season), top = v.filter((x) => x.n === v[0].n);
  const chart = (title: string, f: (s: (typeof d.seasons)[number]) => number, digits: number, h: number, color: string) => {
    const mx = Math.max(...d.seasons.map(f));
    return (
      <div>
        <h3 className="mb-3 text-sm font-medium tracking-wide text-mut">{title}</h3>
        <div className="grid grid-cols-4 items-end gap-3 border-b border-dim">
          {d.seasons.map((s) => (
            <button key={s.annee} aria-pressed={season === s.annee} onClick={() => setSeason(season === s.annee ? "all" : s.annee)} style={{ height: h + 44 }} className={`flex flex-col items-center justify-end transition-opacity duration-200 ${season === "all" || season === s.annee ? "" : "opacity-35"}`} data-tip={`${s.season}${s.annee === last ? ` ${tr("season.current")}` : ""}\n${tr("season.tip", { blocks: tr("common.blocks", { n: s.contres }), games: tr("common.games", { n: s.matchs }) })}\n${tr("season.tipAvg", { avg: num(s.contres / s.matchs, 2) })}`}>
              <span className="num mb-1.5 text-lg font-medium sm:text-xl">{num(f(s), digits)}</span>
              <motion.span className="block w-full max-w-20 origin-bottom rounded-t" style={{ height: Math.max((f(s) / mx) * h, 6), background: s.annee === last ? `repeating-linear-gradient(135deg, ${color} 0 5px, ${color}aa 5px 10px)` : color }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.35, ease: EASE }} />
            </button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-4 gap-3 text-center text-xs text-mut sm:text-[13px]">{d.seasons.map((s) => <span key={s.annee}><span className="num block">{s.season}</span>{s.annee === last && <Live />}</span>)}</div>
      </div>
    );
  };
  return (
    <>
      <SeasonPicker />
      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="card grid gap-7 p-5">{chart(tr("season.total"), (s) => s.contres, 0, 170, "#00B2A9")}{chart(tr("season.average"), (s) => s.contres / s.matchs, 2, 84, "#C4CED4")}</div>
        <div className="card p-5">
          <h3 className="text-2xl font-medium">{season === "all" ? tr("season.whole") : tr("season.one", { s: sn(season) })}</h3>
          <p className="note mt-1 mb-4">{season === last ? tr("season.ongoing", { date: day(g.at(-1)![0]) }) : tr("season.regular")}</p>
          <KV rows={[[tr("season.blocks"), num(n)], [tr("season.games"), g.length], [tr("season.avg"), num(n / g.length, 2)], [tr("season.best"), <span key="r" className="text-orange">{tr("season.bestValue", { n: best, teams: g.filter((x) => x[2] === best).map((x) => x[1]).join(", ") })}</span>], [tr("season.five"), g.filter((x) => x[2] >= 5).length], [tr("season.zero"), g.filter((x) => !x[2]).length], [tr("season.victims"), v.length], [tr("season.most"), <span key="p" className="font-sans [word-spacing:0]">{top.length > 3 ? tr("season.mostMany", { players: tr("common.players", { n: top.length }), n: v[0].n }) : `${top.map((x) => x.v.nom).join(", ")} (${v[0].n})`}</span>], [tr("season.fourth"), pct((q[3] / sum(q)) * 100)]]} />
        </div>
      </div>
      <Recap />
      <Strip />
      <Wingspan />
    </>
  );
}

const Live = () => <span className="mt-1 inline-block rounded-full border border-teal/50 bg-teal/10 px-1.5 py-px font-sans text-[10px] leading-snug font-medium whitespace-nowrap text-teal">{useI18n().tr("season.live")}</span>;

/** Une ligne par saison, saison en cours comprise */
function Recap() {
  const { d, season } = useDash(), { tr, num, pct } = useI18n(), head = "px-2 sm:px-3 py-2 text-right font-medium";
  return (
    <section className="card p-5" aria-labelledby="recap">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h3 id="recap" className="text-xl font-medium">{tr("season.recap")}</h3><span className="note">{tr("season.recapNote")}</span></div>
      <div className="-mx-2 overflow-x-auto sm:-mx-3" role="region" aria-labelledby="recap" tabIndex={0}>
        <table className="w-full text-sm sm:text-[15px] whitespace-nowrap">
          <thead className="text-xs text-mut"><tr><th scope="col" className="px-2 sm:px-3 py-2 text-left font-medium">{tr("common.season")}</th>{[tr("season.games"), tr("season.blocks"), tr("season.average"), tr("profile.pts"), tr("profile.reb"), tr("season.ast"), tr("profile.fg")].map((t) => <th key={t} scope="col" className={head}>{t}</th>)}</tr></thead>
          <tbody>{d.seasons.map((s) => (
            <tr key={s.annee} className={`border-t border-line ${season === s.annee ? "bg-teal/10" : ""}`}>
              <th scope="row" className="px-2 sm:px-3 py-2.5 text-left font-normal"><span className="num mr-2">{s.season}</span>{s.annee === d.meta.saison && <Live />}</th>
              {[num(s.matchs), num(s.contres), num(s.contres / s.matchs, 2), num(s.pts, 1), num(s.reb, 1), num(s.ast, 1), pct(s.fg, 1)].map((v, i) => <td key={i} className={`num px-2 sm:px-3 text-right ${i === 1 ? "font-medium text-teal" : ""}`}>{v}</td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
    </section>
  );
}

/** Une barre par match */
function Strip() {
  const { d, season } = useDash(), { tr, day } = useI18n(), g = gamesOf(d, season), mx = Math.max(...g.map((x) => x[2]));
  return (
    <figure className="card p-5">
      <figcaption className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h3 className="text-xl font-medium">{tr("season.strip")}</h3><span className="note">{tr("season.stripNote")}</span></figcaption>
      <div className="flex h-36 items-end gap-px sm:gap-0.5" role="img" aria-label={tr("season.stripAria", { n: g.length })}>
        {g.map((x, i) => (
          <span key={x[0]} className={`flex h-full min-w-0 flex-1 items-end hover:bg-line ${i && g[i - 1][3] !== x[3] ? "ml-1.5 sm:ml-3" : ""}`} data-tip={`${tr("common.blocks", { n: x[2] })}\n${tr("common.against", { team: d.teams[x[1]] })}\n${day(x[0])}`}>
            <span className="w-full rounded-t-[1px]" style={{ height: x[2] ? `${(x[2] / mx) * 100}%` : 2, background: x[2] >= 8 ? "#FF8200" : x[2] >= 5 ? "#00B2A9" : "#5C6B7D" }} />
          </span>
        ))}
      </div>
    </figure>
  );
}

/** Envergure et largeur de la raquette, à la même échelle : 100 unités = 1 m */
function Wingspan() {
  const { lang, tr, dist } = useI18n(), size = { span: dist(2.44, lang === "en" ? 0 : 2), lane: dist(4.88, lang === "en" ? 0 : 2) };
  const LANE = 488, SPAN = 244, c = LANE / 2, view = { once: true, amount: 0.4 } as const;
  return (
    <figure className="card grid items-center gap-6 p-5 lg:grid-cols-[1fr_1.5fr] lg:p-8">
      <figcaption>
        <h3 className="text-3xl font-semibold">{tr("season.wingTitle")}</h3>
        <p className="note mt-3">{tr("season.wingNote", size)}</p>
      </figcaption>
      <svg viewBox="-14 -14 516 306" className="w-full" role="img" aria-label={tr("season.wingAria", size)}>
        <rect x="0" y="0" width={LANE} height="236" fill="#00B2A9" fillOpacity=".08" stroke="#3B4555" strokeWidth="2" />
        <motion.rect x={c - SPAN / 2} y="0" width={SPAN} height="236" fill="#00B2A9" fillOpacity=".18" initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={view} transition={{ duration: 0.35, ease: EASE }} />
        <g fill="none" stroke="#F8FAFC" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round"><path d={`M${c} 78V146M${c} 146L${c - 24} 226M${c} 146L${c + 24} 226`} /></g>
        <circle cx={c} cy="38" r="15" fill="#F8FAFC" />
        <motion.path d={`M${c - SPAN / 2 + 6} 76H${c + SPAN / 2 - 6}`} stroke="#00B2A9" strokeWidth="12" strokeLinecap="round" initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={view} transition={{ duration: 0.35, ease: EASE }} />
        <g className="num" fontSize="17" textAnchor="middle"><text x={c} y="110" dx="66" fill="#F8FAFC">{size.span}</text><path d={`M0 256H${LANE}M0 249v14M${LANE} 249v14`} stroke="#98A4B3" strokeWidth="1.5" /><text x={c} y="284" fill="#98A4B3">{size.lane}</text></g>
      </svg>
    </figure>
  );
}
