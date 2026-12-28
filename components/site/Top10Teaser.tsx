"use client";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useI18n } from "./i18n";
import { EASE } from "./ui";

/** Encart éditorial entre les paliers et les onglets : ouvre l'onglet Top 10 */
export function Top10Teaser({ onOpen }: { onOpen: () => void }) {
  const { tr, rich } = useI18n();
  return (
    <section aria-labelledby="top10-encart" className="relative overflow-hidden border-t border-line bg-linear-to-r from-gold/12 via-card to-bg">
      <motion.div className="wrap relative flex flex-col items-start gap-6 py-10 sm:py-12 lg:flex-row lg:items-center lg:justify-between" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.5, ease: EASE }}>
        <div>
          <p className="text-sm font-medium text-gold">{tr("top10.kicker")}</p>
          <h2 id="top10-encart" className="mt-2 text-3xl font-semibold sm:text-5xl">{rich("top10.heading", {}, { t: (x) => <span className="text-gold">{x}</span> })}</h2>
          <p className="mt-3 max-w-[56ch] text-base leading-relaxed text-ink/80">{tr("top10.teaser")}</p>
        </div>
        <button className="btn shrink-0 border-gold! bg-gold px-6 font-semibold text-bg hover:brightness-110 max-sm:w-full" onClick={onOpen}>{tr("top10.open")}<ArrowRight size={18} aria-hidden="true" /></button>
      </motion.div>
    </section>
  );
}
