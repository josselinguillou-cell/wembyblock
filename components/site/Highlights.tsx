"use client";
import { motion, type Variants } from "framer-motion";
import { Play } from "lucide-react";
import type { Milestone, Summary } from "@/lib/types";
import { useI18n } from "./i18n";
import { EASE, Face, Tilt } from "./ui";

const GROUP: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.11 } } };
const ITEM: Variants = { hidden: { opacity: 0, y: 34 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 110, damping: 17 } } };

/** Chiffres clés et paliers de carrière, entre l'accueil et les onglets */
export function Highlights({ s, portraits, onMilestone, ready }: { s: Summary; portraits: string; onMilestone: (m: Milestone) => void; ready: boolean }) {
  const { tr, num, day, ord } = useI18n();
  const facts: [string, string, string?][] = [[num(s.total / s.games, 2), tr("hero.perGame"), "text-teal"], [String(s.record), tr("hero.record"), "text-orange"], [String(s.streak), tr("hero.streak")], [String(s.threes), tr("hero.threes"), "text-rose"]];
  return (
    <section id="reperes" className="-scroll-mt-20 overflow-x-clip py-8 sm:py-10" aria-label={tr("hero.milestones")}>
      <motion.div className="wrap grid gap-5 sm:gap-6" variants={GROUP} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.2 }}>
        <motion.dl variants={ITEM} className="grid w-full grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-center">
          {facts.map(([v, l, c]) => <div key={l} className="flex flex-row-reverse items-center justify-end gap-2.5 rounded-lg border border-line border-t-white/15 bg-card/80 px-3 py-1 text-left"><dt className="text-xs leading-tight text-ink/80">{l}</dt><dd className={`num text-xl font-semibold ${c ?? ""}`}>{v}</dd></div>)}
        </motion.dl>
        <motion.div variants={ITEM} className="relative w-full pt-3">
          <motion.div aria-hidden="true" className="absolute inset-x-0 top-[5px] h-px origin-left bg-linear-to-r from-orange via-orange/60 to-orange/10" initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, delay: 0.2, ease: EASE }} />
          <ol className="-mr-4 flex snap-x gap-3 overflow-x-auto pr-4 pb-1 [scrollbar-width:none] lg:mr-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:pr-0" aria-label={tr("hero.milestones")}>
            {s.milestones.map((m) => (
              <li key={m.n} className="w-64 shrink-0 snap-start lg:w-auto">
                <Tilt className="h-full overflow-hidden">
                  <button disabled={!ready} onClick={() => onMilestone(m)} className="group relative flex h-full w-full items-center gap-3 px-2.5 py-1.5 text-left">
                    <Face name={m.victimName ?? "Victor Wembanyama"} model={portraits} size={42} />
                    <span aria-hidden="true" className="absolute bottom-1 left-9.5 grid size-5 place-items-center rounded-full border border-bg bg-orange text-bg"><Play size={9} fill="currentColor" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-baseline gap-x-1.5 leading-snug"><b className="font-disp text-[15px] font-medium whitespace-nowrap uppercase group-hover:text-orange">{tr("hero.milestone", { n: ord(m.n, true) })}</b> <span className="text-[13px] whitespace-nowrap text-ink/85"><span aria-hidden="true" className="mr-1.5 text-orange">•</span>{day(m.date)}</span></span>
                      <span className="mt-0.5 block truncate text-[13px] text-mut">{m.victimName ? tr("hero.on", { name: m.victimName }) : tr("common.against", { team: m.opponent })}</span>
                    </span>
                  </button>
                </Tilt>
              </li>
            ))}
          </ol>
        </motion.div>
      </motion.div>
    </section>
  );
}
