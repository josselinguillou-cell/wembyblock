"use client";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { ChartColumn, Crosshair, Play, ShieldCheck, Users } from "lucide-react";
import { type KeyboardEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useSave } from "@/lib/save";
import type { SeasonFilter } from "@/lib/stats";
import { summarize } from "@/lib/stats";
import type { Milestone, NextGame, SiteConfig, Summary, WembyData } from "@/lib/types";
import { About } from "./About";
import { ClipDrawer } from "./ClipDrawer";
import { type Dash, DashContext, type Drawer } from "./context";
import { CourtTab } from "./CourtTab";
import { Footer } from "./Footer";
import { Hero } from "./Hero";
import { PlayersTab } from "./PlayersTab";
import { RadarTab } from "./RadarTab";
import { SeasonTab } from "./SeasonTab";
import { TicketBar } from "./TicketBar";
import { EASE, Tip } from "./ui";
import { UntouchablesTab } from "./UntouchablesTab";

const TABS = [
  ["saisons", "Vue par saison", "Saisons", ChartColumn, SeasonTab], ["joueurs", "Joueurs contrés", "Contrés", Users, PlayersTab], ["intouchables", "Les Intouchables", "Intouch.", ShieldCheck, UntouchablesTab],
  ["radar", "Radar prochain match", "Radar", Crosshair, RadarTab], ["terrain", "Terrain et vidéothèque", "Terrain", Play, CourtTab],
] as const;
type Tab = (typeof TABS)[number][0];

export function Site({ data: d, error, summary, api, config }: { data: WembyData | null; error?: Error | null; summary: Summary; api: NextGame | null; config: SiteConfig }) {
  const [tab, setTab] = useState<Tab>("saisons"), [season, setSeason] = useState<SeasonFilter>("all"), [drawer, setDrawer] = useState<Drawer | null>(null), [about, setAbout] = useState(false), save = useSave();
  const s = useMemo(() => (d ? summarize(d) : summary), [d, summary]);
  const open = useCallback<Dash["open"]>((list, at = 0, victim) => setDrawer({ list, at, victim }), []);
  const dash = useMemo<Dash | null>(() => d && { d, api, config, season, setSeason, open, save }, [d, api, config, season, open, save]);
  const show = useCallback((t: Tab, scroll = false) => {
    setTab(t);
    try { history.replaceState(null, "", `#${t}`); } catch { /* adresse non modifiable */ }
    if (scroll) document.getElementById("explorer")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, []);
  useEffect(() => { const h = location.hash.slice(1); if (TABS.some((t) => t[0] === h)) show(h as Tab, true); }, [show]);
  const milestone = (m: Milestone) => open(s.milestones.map((x) => x.clip ?? x), s.milestones.indexOf(m));
  const keys = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const n = TABS[(TABS.findIndex((t) => t[0] === tab) + step + TABS.length) % TABS.length][0];
    show(n); document.getElementById(`onglet-${n}`)?.focus();
  };
  const View = TABS.find((t) => t[0] === tab)![4];
  return (
    <MotionConfig reducedMotion="user">
      <TicketBar d={d} api={api} save={save} onAbout={() => setAbout(true)} />
      <main>
        <Hero s={s} ready={!!d} onTab={(t) => show(t, true)} onMilestone={milestone} />
        <section id="explorer" className="scroll-mt-15 border-t border-line" aria-label="Explorer les contres">
          <div className="sticky top-15 z-20 border-b border-line bg-bg/95 backdrop-blur-sm">
            <div role="tablist" aria-label="Vues" onKeyDown={keys} className="wrap grid grid-cols-5 lg:flex lg:gap-2">
              {TABS.map(([id, long, short, Icon]) => (
                <button key={id} id={`onglet-${id}`} role="tab" aria-selected={tab === id} aria-controls="vue" aria-label={long} tabIndex={tab === id ? 0 : -1} onClick={() => { show(id); const y = document.getElementById("explorer")!.offsetTop - 60; if (scrollY > y) scrollTo({ top: y }); }} className={`relative flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-200 sm:text-[13px] lg:flex-row lg:gap-2 lg:px-4 lg:text-[15px] ${tab === id ? "text-ink" : "text-mut hover:text-ink"}`}>
                  <Icon size={18} aria-hidden="true" className={tab === id ? "text-teal" : ""} /><span className="lg:hidden">{short}</span><span className="max-lg:hidden">{long}</span>
                  {tab === id && <motion.span layoutId="onglet" className="absolute inset-x-1 -bottom-px h-[3px] rounded-t bg-teal lg:inset-x-3" transition={{ duration: 0.28, ease: EASE }} />}
                </button>
              ))}
            </div>
          </div>
          <div id="vue" role="tabpanel" aria-labelledby={`onglet-${tab}`} className="wrap min-h-[80svh] py-8 sm:py-10">
            {error && !d ? <p role="alert">Le fichier de données n’a pas pu être chargé. Rechargez la page.</p>
              : !dash ? <div className="grid gap-4" aria-label="Chargement"><div className="sk h-10 w-64" /><div className="sk h-72" /><div className="sk h-40" /></div>
              : <DashContext value={dash}><AnimatePresence mode="wait" initial={false}><motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: EASE }}><View /></motion.div></AnimatePresence>
                <AnimatePresence>{drawer && <ClipDrawer {...drawer} onClose={() => setDrawer(null)} />}</AnimatePresence></DashContext>}
          </div>
        </section>
      </main>
      <Footer d={d} legal={config.legal} onAbout={() => setAbout(true)} />
      <AnimatePresence>{about && <About d={d} legal={config.legal} onClose={() => setAbout(false)} />}</AnimatePresence>
      <Tip />
    </MotionConfig>
  );
}
