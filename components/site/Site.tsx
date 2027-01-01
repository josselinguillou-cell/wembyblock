"use client";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { usePathname } from "next/navigation";
import { type ReactNode, useCallback, useMemo, useState } from "react";
import { useNextSpursGame } from "@/hooks/useNextSpursGame";
import { useWembyData } from "@/hooks/useWembyData";
import { accentOf, isPage, pageOf } from "@/lib/pages";
import { useSave } from "@/lib/save";
import { type SeasonFilter, summarize } from "@/lib/stats";
import type { Milestone, SiteConfig, Summary } from "@/lib/types";
import { About } from "./About";
import { type Dash, DashContext, type Drawer, type Shell, ShellContext } from "./context";
import { Footer } from "./Footer";
import { useI18n } from "./i18n";
import { TicketBar } from "./TicketBar";
import { Tip } from "./ui";
import { VideoDrawer } from "./VideoDrawer";

/** Cadre commun à toutes les pages. Les données ne sont chargées qu'une fois ; la saison choisie suit le visiteur. */
export function Site({ summary, config, children }: { summary: Summary; config: SiteConfig; children: ReactNode }) {
  const { data: d, error } = useWembyData(), { game, source } = useNextSpursGame(d?.schedule), api = source === "api" ? game : null;
  const { lang } = useI18n(), page = pageOf(usePathname()), [season, setSeason] = useState<SeasonFilter>("all"), [drawer, setDrawer] = useState<Drawer | null>(null), [about, setAbout] = useState(false), save = useSave();
  const s = useMemo(() => (d ? summarize(d) : summary), [d, summary]);
  const open = useCallback<Dash["open"]>((list, at = 0, victim) => setDrawer({ list, at, victim }), [setDrawer]);
  const dash = useMemo<Dash | null>(() => d && { d, api, config, season, setSeason, open, save }, [d, api, config, season, open, save]);
  const shell = useMemo<Shell>(() => ({ s, config, ready: !!d, failed: !!error && !d, onMilestone: (m: Milestone) => open(s.milestones.map((x) => x.clip ?? x), s.milestones.indexOf(m)) }), [s, config, d, error, open]);
  const legal = config.legal && `/${lang}${config.legal}`;
  return (
    <MotionConfig reducedMotion="user">
      <div className="contents" style={accentOf(page)}>
      <TicketBar d={s.ticket} api={api} save={save} onAbout={() => setAbout(true)} />
      <main>
        <ShellContext value={shell}>
          {isPage(page) ? <DashContext value={dash}><div className="wrap overflow-x-clip py-8 sm:py-10">{children}</div></DashContext> : children}
        </ShellContext>
      </main>
      <Footer d={d} legal={legal} onAbout={() => setAbout(true)} />
      {dash && <DashContext value={dash}><AnimatePresence>{drawer && <VideoDrawer {...drawer} onClose={() => setDrawer(null)} />}</AnimatePresence></DashContext>}
      <AnimatePresence>{about && <About d={d} legal={legal} onClose={() => setAbout(false)} />}</AnimatePresence>
      <Tip />
      </div>
    </MotionConfig>
  );
}
