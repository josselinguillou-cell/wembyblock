"use client";
import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { clipIndex, type TopBlock } from "@/lib/top10";
import { sourcesOf } from "@/lib/videoSources";
import { useDash } from "./context";
import { useI18n } from "./i18n";
import { SportScienceBreakdown } from "./SportScienceBreakdown";
import { EASE, Portrait, Title } from "./ui";

/** Or, argent, bronze */
const MEDAL: Record<number, { text: string; border: string }> = {
  1: { text: "bg-linear-to-b from-[#ffe9a8] via-gold to-[#a87716] bg-clip-text text-transparent", border: "border-gold/60!" },
  2: { text: "bg-linear-to-b from-white via-[#c4ced4] to-[#75818c] bg-clip-text text-transparent", border: "border-[#c4ced4]/50!" },
  3: { text: "bg-linear-to-b from-[#ffd2a6] via-[#cd7f32] to-[#7a4517] bg-clip-text text-transparent", border: "border-[#cd7f32]/60!" },
};

export function Top10Tab() {
  const { lang, tr, rich, longDay, quarterShort } = useI18n(), { d, open, config } = useDash(), [list, setList] = useState<TopBlock[] | null>(null), [failed, setFailed] = useState(false), [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    const ac = new AbortController();
    fetch("/data/top10_blocks.json", { signal: ac.signal }).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((l: TopBlock[]) => { if (!ac.signal.aborted) setList([...l].sort((a, b) => b.rank - a.rank)); })
      .catch(() => { if (!ac.signal.aborted) setFailed(true); });
    return () => ac.abort();
  }, []);
  const clips = useMemo(() => (list ?? []).map((b) => clipIndex(d, b)), [list, d]);
  /** Ce que la fiche vidéo pourra montrer : le contre calé, le résumé du match, ou une recherche */
  const video = (i: number) => { const s = clips[i] < 0 || !config.iframe ? [] : sourcesOf(d, d.clips[clips[i]]); return s.some((x) => x.start != null) ? "videoClip" : s.length ? "videoRecap" : "videoFind"; };
  const watch = (i: number) => { const known = clips.filter((c) => c >= 0); open(known, known.indexOf(clips[i])); };
  const toggle = (rank: number | null) => {
    setActive(rank);
    // Une fois le panneau affiché, et l'éventuel panneau précédent refermé, le schéma se place sous les onglets.
    if (rank) setTimeout(() => document.getElementById(`analyse-${rank}`)?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }), 60);
  };
  return (
    <div className="grid gap-6 sm:gap-8">
      <Title sub={tr("top10.sub")}>{rich("top10.heading", {}, { t: (x) => <span className="text-teal">{x}</span> })}</Title>
      {failed && <p role="alert">{tr("top10.loadError")}</p>}
      {!list && !failed && <div className="grid gap-4" aria-label={tr("site.loading")}><div className="sk h-52" /><div className="sk h-52" /><div className="sk h-52" /></div>}
      {list && (
        <ol reversed start={list.length} className="grid gap-5">
          {list.map((b, i) => {
            const medal = MEDAL[b.rank], on = active === b.rank, panel = `analyse-${b.rank}`;
            return (
              <motion.li key={b.rank} className={`card overflow-hidden ${medal?.border ?? ""}`} initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }} transition={{ duration: 0.45, ease: EASE }}>
                <article className="grid gap-5 p-5 sm:p-7 md:grid-cols-[172px_1fr] md:gap-9">
                  <div className="flex items-center justify-between gap-4 md:flex-col md:items-start md:justify-start">
                    <span className={`big text-[88px] tracking-tight sm:text-[120px] ${medal?.text ?? "text-ink/30"}`}><span className="sr-only">{tr("top10.rankOf", { n: String(b.rank) })}</span><span aria-hidden="true">#{b.rank}</span></span>
                    <Portrait name={b.victim} size={76} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-teal">{b.category[lang]}</p>
                    <h3 className="mt-1.5 text-2xl font-semibold sm:text-3xl">{b.title[lang]}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-ink/75">{tr("clip.on", { name: b.victim })}, {tr("clip.where", { team: d.teams[b.opponent], date: longDay(b.date) })}<span className="whitespace-nowrap text-mut"> · {quarterShort(b.quarter)} <span className="num">{b.clock}</span></span></p>
                    <div className="mt-5 border-t border-line pt-4">
                      <h4 className="text-sm font-semibold text-mut">{tr("top10.why")}</h4>
                      <p className="mt-2 max-w-[68ch] text-base leading-relaxed sm:text-[17px]">{b.whyChosen[lang]}</p>
                    </div>
                    <button className={`btn mt-5 max-sm:w-full ${on ? "" : "btn-on"}`} aria-expanded={on} aria-controls={panel} onClick={() => toggle(on ? null : b.rank)}>{tr(on ? "top10.hide" : "top10.analyse")}<ChevronDown size={17} aria-hidden="true" className={`transition-transform duration-200 ${on ? "rotate-180" : ""}`} /></button>
                  </div>
                </article>
                <div id={panel}>{on && <SportScienceBreakdown b={b} video={video(i)} onVideo={() => watch(i)} />}</div>
              </motion.li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
