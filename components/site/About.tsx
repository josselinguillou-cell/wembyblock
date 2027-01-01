"use client";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import type { Key, Vars } from "@/lib/i18n";
import { site } from "@/lib/site";
import type { WembyData } from "@/lib/types";
import { useI18n } from "./i18n";
import { EASE, useModal } from "./ui";

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-t border-line pt-5"><h3 className="mb-3 text-xl font-medium">{title}</h3><div className="space-y-3 text-[15px] leading-relaxed text-mut [&_strong]:font-semibold [&_strong]:text-ink">{children}</div></section>
);

export function About({ d, legal, onClose }: { d: WembyData | null; legal: string; onClose: () => void }) {
  const ref = useModal(), m = d?.model, auto = d?.meta.source === "balldontlie";
  const { tr, rich, num, pct, dist } = useI18n(), near = dist(3, 0), b = (k: Key, v?: Vars) => rich(k, v, { b: (t) => <strong>{t}</strong> });
  return (
    <dialog ref={ref} aria-labelledby="apropos" className="fixed inset-0 m-0 grid h-dvh max-h-none w-screen max-w-none items-end overflow-hidden bg-transparent text-ink backdrop:bg-transparent sm:place-items-center" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <motion.div className="absolute inset-0 bg-black/70" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
      <motion.div className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-line bg-card sm:max-h-[85dvh] sm:max-w-2xl sm:rounded-2xl" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.25, ease: EASE }}>
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-7"><h2 id="apropos" className="text-2xl font-medium">{tr("common.about")}</h2><button className="btn w-11 shrink-0 px-0" aria-label={tr("common.close")} onClick={onClose}><X size={19} aria-hidden="true" /></button></div>
        <div className="space-y-7 overflow-y-auto px-5 py-6 sm:px-7 [&>:first-child]:border-0 [&>:first-child]:pt-0" tabIndex={0} role="region" aria-label={tr("about.content")}>
          <Part title={tr("about.aTitle")}>
            <p>{tr("about.a1")}</p>
            <p>{tr("about.a2")}</p>
          </Part>
          <Part title={tr("about.mTitle")}>
            <p>{b(auto ? "about.dataAuto" : "about.dataManual")} {tr("about.data2")}</p>
            <p>{b("about.sim")}</p>
            <ul className="list-disc space-y-1.5 pl-5 marker:text-accent">
              <li>{b("about.f1")}</li>
              <li>{m ? b("about.f2x", { d: near, near: pct(m.tauxProche * 100, 1), far: pct(m.tauxLoin * 100, 1) }) : b("about.f2", { d: near })}</li>
              <li>{m ? b("about.f3x", { m: m.fatigueSeuil, p: pct(m.fatigueParMinute * 100, 1) }) : b("about.f3")}</li>
              <li>{m ? b("about.f4x", { x: num(m.fautes, 2) }) : b("about.f4")}</li>
            </ul>
            <p>{m && m.calibration !== 1 && `${tr("about.k", { k: num(m.calibration, 2) })} `}{tr("about.bet")}</p>
            <p>{b("about.video")}</p>
          </Part>
          <Part title={tr("about.lTitle")}>
            <p>{b("about.l1", { domain: site.domain })}</p>
            <p>{tr("about.l2")}</p>
            {legal && <p><a className="text-ink underline" href={legal}>{tr("about.l3")}</a></p>}
          </Part>
        </div>
      </motion.div>
    </dialog>
  );
}
