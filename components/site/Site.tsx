"use client";
import { AnimatePresence, motion, MotionConfig, type Variants } from "framer-motion";
import { Briefcase, ChartColumn, Crosshair, Play, ShieldCheck, Users } from "lucide-react";
import { type KeyboardEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useSave } from "@/lib/save";
import type { SeasonFilter } from "@/lib/stats";
import { summarize } from "@/lib/stats";
import { JOBS, type JobId } from "@/lib/jobs";
import type { Milestone, NextGame, SiteConfig, Summary, WembyData } from "@/lib/types";
import { About } from "./About";
import { VideoDrawer } from "./VideoDrawer";
import { type Dash, DashContext, type Drawer } from "./context";
import { CourtTab } from "./CourtTab";
import { Footer } from "./Footer";
import { Hero } from "./Hero";
import { Highlights } from "./Highlights";
import { useI18n } from "./i18n";
import { JobsBanner, JobsTab } from "./JobsTab";
import { PlayersTab } from "./PlayersTab";
import { RadarTab } from "./RadarTab";
import { SeasonTab } from "./SeasonTab";
import { TicketBar } from "./TicketBar";
import { EASE, Tip } from "./ui";
import { UntouchablesTab } from "./UntouchablesTab";

const TABS = [
  ["saisons", ChartColumn, SeasonTab], ["joueurs", Users, PlayersTab], ["intouchables", ShieldCheck, UntouchablesTab],
  ["radar", Crosshair, RadarTab], ["terrain", Play, CourtTab], ["jobs", Briefcase, JobsTab],
] as const;
type Tab = (typeof TABS)[number][0];
const order = (t: Tab) => TABS.findIndex((x) => x[0] === t);
const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
/** Les vues glissent dans le sens de la navigation */
const VIEW: Variants = { enter: (dir: number) => ({ opacity: 0, x: dir * 56, scale: 0.985 }), center: { opacity: 1, x: 0, scale: 1 }, exit: (dir: number) => ({ opacity: 0, x: dir * -56, scale: 0.985 }) };

export function Site({ data: d, error, summary, api, config }: { data: WembyData | null; error?: Error | null; summary: Summary; api: NextGame | null; config: SiteConfig }) {
  const { tr, lang } = useI18n(), [[tab, dir], setView] = useState<[Tab, number]>(["saisons", 1]), [season, setSeason] = useState<SeasonFilter>("all"), [drawer, setDrawer] = useState<Drawer | null>(null), [about, setAbout] = useState(false), [job, setJob] = useState<JobId>(JOBS[0].id), save = useSave();
  const s = useMemo(() => (d ? summarize(d) : summary), [d, summary]);
  const open = useCallback<Dash["open"]>((list, at = 0, victim) => setDrawer({ list, at, victim }), []);
  const dash = useMemo<Dash | null>(() => d && { d, api, config, season, setSeason, job, setJob, open, save }, [d, api, config, season, job, open, save]);
  const show = useCallback((t: Tab, scroll = false) => {
    setView(([from]) => [t, order(t) < order(from) ? -1 : 1]);
    try { history.replaceState(null, "", `#${t}`); } catch { /* adresse non modifiable */ }
    if (scroll) scrollToId("explorer");
  }, []);
  useEffect(() => { const h = location.hash.slice(1); if (TABS.some((t) => t[0] === h)) show(h as Tab, true); }, [show]);
  const milestone = (m: Milestone) => open(s.milestones.map((x) => x.clip ?? x), s.milestones.indexOf(m));
  const keys = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const n = TABS[(TABS.findIndex((t) => t[0] === tab) + step + TABS.length) % TABS.length][0];
    show(n); document.getElementById(`onglet-${n}`)?.focus();
  };
  const View = TABS.find((t) => t[0] === tab)![2];
  return (
    <MotionConfig reducedMotion="user">
      <TicketBar d={s.ticket} api={api} save={save} onAbout={() => setAbout(true)} />
      <main>
        <Hero s={s} photo={config.hero} onScroll={() => scrollToId("reperes")} />
        <Highlights s={s} portraits={config.portraits} ready={!!d} onMilestone={milestone} />
        <JobsBanner onOpen={() => show("jobs", true)} />
        <section id="explorer" className="scroll-mt-16 border-t border-line" aria-label={tr("tabs.explore")}>
          <div className="sticky top-16 z-20 border-b border-line bg-bg/95 backdrop-blur-sm">
            <div role="tablist" aria-label={tr("tabs.label")} onKeyDown={keys} className="wrap grid grid-cols-6 max-sm:px-1 lg:flex lg:gap-2">
              {TABS.map(([id, Icon]) => (
                <button key={id} id={`onglet-${id}`} role="tab" aria-selected={tab === id} aria-controls="vue" aria-label={tr(`tabs.${id}`)} tabIndex={tab === id ? 0 : -1} onClick={() => { show(id); const y = document.getElementById("explorer")!.offsetTop - 64; if (scrollY > y) scrollTo({ top: y }); }} className={`relative flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-200 sm:text-[13px] lg:flex-row lg:gap-2 lg:px-3 lg:text-[15px] xl:px-4 ${tab === id ? "text-ink" : "text-mut hover:text-ink"}`}>
                  <Icon size={18} aria-hidden="true" className={`relative z-1 ${tab === id ? "text-teal" : ""}`} /><span className="relative z-1 lg:hidden">{tr(`tabsShort.${id}`)}</span><span className="relative z-1 max-lg:hidden">{tr(`tabs.${id}`)}</span>
                  {tab === id && <motion.span layoutId="activeTab" className="absolute inset-x-1 inset-y-0 border-b-[3px] border-teal bg-linear-to-t from-teal/22 to-transparent shadow-[0_10px_22px_-10px_#00B2A9]" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
                </button>
              ))}
            </div>
          </div>
          <div id="vue" role="tabpanel" aria-labelledby={`onglet-${tab}`} className="wrap min-h-[80svh] overflow-x-clip py-8 sm:py-10">
            {error && !d ? <p role="alert">{tr("site.dataError")}</p>
              : !dash ? <div className="grid gap-4" aria-label={tr("site.loading")}><div className="sk h-10 w-64" /><div className="sk h-72" /><div className="sk h-40" /></div>
              : <DashContext value={dash}><AnimatePresence mode="wait" initial={false} custom={dir}><motion.div key={tab} custom={dir} variants={VIEW} initial="enter" animate="center" exit="exit" transition={{ duration: 0.24, ease: EASE }}><View /></motion.div></AnimatePresence>
                <AnimatePresence>{drawer && <VideoDrawer {...drawer} onClose={() => setDrawer(null)} />}</AnimatePresence></DashContext>}
          </div>
        </section>
      </main>
      <Footer d={d} legal={config.legal && `/${lang}${config.legal}`} onAbout={() => setAbout(true)} />
      <AnimatePresence>{about && <About d={d} legal={config.legal && `/${lang}${config.legal}`} onClose={() => setAbout(false)} />}</AnimatePresence>
      <Tip />
    </MotionConfig>
  );
}
