"use client";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { usePathname } from "next/navigation";
import { type ReactNode, useCallback, useMemo, useState } from "react";
import { useNextSpursGame } from "@/hooks/useNextSpursGame";
import { useWembyData } from "@/hooks/useWembyData";
import { isPage, pageOf } from "@/lib/pages";
import { useSave } from "@/lib/save";
import { type SeasonFilter, summarize } from "@/lib/stats";
import type { Milestone, SiteConfig, Summary } from "@/lib/types";
import { About } from "./About";
import { AdSlot, ConsentBanner } from "./Ads";
import { type Dash, DashContext, type Drawer, type Shell, ShellContext } from "./context";
import { Footer } from "./Footer";
import { useI18n } from "./i18n";
import { TicketBar } from "./TicketBar";
import { EASE, Tip, Title } from "./ui";
import { VideoDrawer } from "./VideoDrawer";

/** Cadre commun à toutes les pages. Les données ne sont chargées qu'une fois ; la saison choisie suit le visiteur. */
export function Site({ summary, config, children }: { summary: Summary; config: SiteConfig; children: ReactNode }) {
  const { data: d, error } = useWembyData(), { game, source } = useNextSpursGame(d?.schedule), api = source === "api" ? game : null;
  const { tr, lang } = useI18n(), page = pageOf(usePathname()), [season, setSeason] = useState<SeasonFilter>("all"), [drawer, setDrawer] = useState<Drawer | null>(null), [about, setAbout] = useState(false), save = useSave();
  const s = useMemo(() => (d ? summarize(d) : summary), [d, summary]);
  const open = useCallback<Dash["open"]>((list, at = 0, victim) => setDrawer({ list, at, victim }), [setDrawer]);
  const dash = useMemo<Dash | null>(() => d && { d, api, config, season, setSeason, open, save }, [d, api, config, season, open, save]);
  const shell = useMemo<Shell>(() => ({ s, config, ready: !!d, onMilestone: (m: Milestone) => open(s.milestones.map((x) => x.clip ?? x), s.milestones.indexOf(m)) }), [s, config, d, open]);
  const legal = config.legal && `/${lang}${config.legal}`;
  return (
    <MotionConfig reducedMotion="user">
      <TicketBar d={s.ticket} api={api} save={save} onAbout={() => setAbout(true)} />
      <main>
        <ShellContext value={shell}>
          {!isPage(page) ? children : (
            <div className="wrap min-h-[80svh] overflow-x-clip py-8 sm:py-10">
              {error && !d ? <p role="alert">{tr("site.dataError")}</p>
                : !dash ? <div className="grid gap-4" aria-busy="true"><Title>{tr(`pages.${page}.title`)}</Title><div className="sk h-72" role="status" aria-label={tr("site.loading")} /><div className="sk h-40" /></div>
                : <DashContext value={dash}><motion.div key={page} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, ease: EASE }}>{children}</motion.div></DashContext>}
            </div>
          )}
        </ShellContext>
      </main>
      <AdSlot />
      <Footer d={d} legal={legal} onAbout={() => setAbout(true)} />
      {dash && <DashContext value={dash}><AnimatePresence>{drawer && <VideoDrawer {...drawer} onClose={() => setDrawer(null)} />}</AnimatePresence></DashContext>}
      <AnimatePresence>{about && <About d={d} legal={legal} onClose={() => setAbout(false)} />}</AnimatePresence>
      <ConsentBanner legal={legal} />
      <Tip />
    </MotionConfig>
  );
}
