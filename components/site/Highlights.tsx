"use client";
import { motion, type Variants } from "framer-motion";
import { ArrowRight, Play } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { run } from "@/lib/playoffs";
import type { Milestone, Summary } from "@/lib/types";
import { useI18n } from "./i18n";
import { EASE, Face } from "./ui";

const GROUP: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.11 } } };
const ITEM: Variants = { hidden: { opacity: 0, y: 34 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 110, damping: 17 } } };

/** Chiffres clés et paliers de carrière, entre l'accueil et les onglets */
export function Highlights({ s, portraits, onMilestone, ready }: { s: Summary; portraits: string; onMilestone: (m: Milestone) => void; ready: boolean }) {
  const { lang, tr, num, day, ord } = useI18n();
  const facts: [string, string][] = [[num(s.total / s.games, 2), tr("hero.perGame")], [String(s.record), tr("hero.record")], [String(s.streak), tr("hero.streak")]];
  return (
    <section id="reperes" className="-scroll-mt-20 overflow-x-clip py-12 sm:py-16 lg:py-20" aria-label={tr("hero.milestones")}>
      <motion.div className="wrap grid gap-4 sm:gap-6" variants={GROUP} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.15 }}>
        <motion.dl variants={ITEM} className="pane p-5 sm:p-8 grid fiesta grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4 lg:gap-0">
          {facts.map(([v, l]) => (
            <div key={l} className="flex flex-col-reverse justify-end gap-2 lg:gap-3 lg:pr-6">
              <dt className="max-w-[24ch] text-[15px] text-balance leading-snug text-ink/75 sm:text-base">{l}</dt>
              <dd className="big text-[56px] text-accent sm:text-[72px] lg:text-[84px]">{v}</dd>
            </div>
          ))}
          <div className="flex flex-col-reverse justify-end gap-2 lg:gap-3 lg:pr-6">
            <dt className="max-w-[24ch] text-[15px] leading-snug text-ink/75 sm:text-base">
              {tr("hero.playoffs")}
              <span className="mt-1 block text-sm text-mut">{tr("hero.playoffsStats", { avg: num(run.avg("blk"), 2), best: run.best })}</span>
              <Link href={`/${lang}/stats#playoffs`} className="group mt-1 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-accent hover:text-ink">{tr("hero.playoffsLink")}<ArrowRight size={15} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" /></Link>
            </dt>
            <dd className="big text-[56px] text-accent sm:text-[72px] lg:text-[84px]">{run.blocks}</dd>
          </div>
        </motion.dl>
        <motion.div variants={ITEM} className="pane p-5 sm:p-8">
          <h2 className="text-2xl font-semibold sm:text-3xl">{tr("hero.milestones")}</h2>
          {/* Une seule frise : verticale sur téléphone, horizontale sur ordinateur */}
          <ol className="relative mt-6 grid gap-2 sm:mt-8 lg:grid-cols-4 lg:gap-0">
            <motion.li aria-hidden="true" role="presentation" className="absolute top-8 bottom-8 left-8 w-px origin-top bg-dim lg:hidden" initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 1.2, delay: 0.2, ease: EASE }} />
            <motion.li aria-hidden="true" role="presentation" className="absolute inset-x-0 top-8 h-px origin-left bg-dim max-lg:hidden" initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, delay: 0.2, ease: EASE }} />
            {s.milestones.map((m, i) => (
              <li key={m.n} className="relative" style={{ "--accent": `var(--color-${["teal", "rose", "orange"][i % 3]})` } as CSSProperties}>
                <button disabled={!ready} onClick={() => onMilestone(m)} className="group flex w-full items-center gap-5 py-2 text-left lg:flex-col lg:items-start lg:gap-5 lg:py-0 lg:pr-6">
                  <span className="relative shrink-0 rounded-full bg-bg ring-6 ring-bg">
                    <Face name={m.victimName ?? "Victor Wembanyama"} model={portraits} size={64} />
                    <span aria-hidden="true" className="absolute -right-1 -bottom-1 grid size-7 place-items-center rounded-full border-2 border-bg bg-accent text-bg transition-transform duration-200 group-hover:scale-115"><Play size={11} fill="currentColor" /></span>
                  </span>
                  <span className="min-w-0">
                    <b className="block font-disp text-[22px] leading-tight font-semibold uppercase transition-colors duration-200 group-hover:text-accent sm:text-2xl">{tr("hero.milestone", { n: ord(m.n, true) })}</b>
                    <span className="mt-1 block text-base leading-snug text-ink/85">{m.victimName ? tr("hero.on", { name: m.victimName }) : tr("common.against", { team: m.opponent })}</span>
                    <span className="mt-0.5 block text-sm text-mut">{day(m.date)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </motion.div>
      </motion.div>
    </section>
  );
}
