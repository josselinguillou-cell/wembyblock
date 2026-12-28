"use client";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { Crosshair, LayoutGrid, Play } from "lucide-react";
import { useEffect } from "react";
import type { Milestone, Summary } from "@/lib/types";
import { useI18n } from "./i18n";
import { EASE } from "./ui";

/** Compteur mécanique : chaque chiffre défile jusqu'à sa valeur */
function Odometer({ value }: { value: number }) {
  return (
    <span className="big flex text-[clamp(150px,min(31vw,40svh),400px)] leading-[0.92]! font-bold!">
      <span className="sr-only">{value}</span>
      {String(value).split("").map((c, i) => (
        <span key={i} aria-hidden="true" className="block h-[1em] w-[0.5em] overflow-hidden text-center">
          <motion.span className="block" initial={{ y: "0%" }} animate={{ y: `${-10 * (+c + 10)}%` }} transition={{ duration: 1.1 + i * 0.15, ease: EASE }} style={{ height: "10em" }}>
            {Array.from({ length: 20 }, (_, n) => <span key={n} className="block h-[1em] leading-none">{n % 10}</span>)}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

const RULE = 4, RIM = 3.05, REACH = 3.96;
/** Règle de 0 à 4 m (13 pieds en anglais) ; la jauge monte jusqu'à l'atteinte de Wembanyama */
function LaserRule() {
  const { lang, tr, num } = useI18n(), feet = lang === "en", unit = feet ? 0.3048 : 1, u = feet ? "ft" : "m", at = (m: number) => `${(m / RULE) * 100}%`;
  const ticks = feet ? Array.from({ length: 27 }, (_, i) => i / 2) : Array.from({ length: 41 }, (_, i) => i / 10), shown = (v: number) => num(v / unit, feet ? 0 : 2);
  return (
    <div className="absolute inset-y-10 left-4 w-9 sm:left-6 sm:w-16" role="img" aria-label={tr("hero.ruler")}>
      <div className="absolute inset-y-0 left-0 w-px bg-dim" />
      <motion.div className="absolute bottom-0 left-[-1px] w-[3px] origin-bottom rounded bg-teal shadow-[0_0_14px_#00B2A9aa]" style={{ height: at(REACH) }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 1.2, ease: EASE }} />
      {ticks.map((m) => {
        const full = m % (feet ? 2 : 1) === 0, half = m % (feet ? 1 : 0.5) === 0;
        return (
          <span key={m} className={`absolute left-0 h-px bg-dim ${full ? "w-4" : half ? "w-2.5" : "w-1.5 max-sm:hidden"}`} style={{ bottom: at(m * unit) }}>
            {full && m * unit < 2.9 && <span className="num absolute -top-2 left-5 text-[11px] whitespace-nowrap text-mut">{m}<span className="max-sm:hidden"> {u}</span></span>}
          </span>
        );
      })}
      <span className="absolute left-0 h-px w-8 bg-ink sm:w-14" style={{ bottom: at(RIM) }}>
        <span className="num absolute top-1 left-2 text-[11px] leading-tight whitespace-nowrap text-mut sm:left-3"><b className="font-medium text-ink">{shown(RIM)}</b><span className="max-sm:hidden"> {u}</span><br /><span className="max-sm:hidden">{tr("hero.rim")}</span></span>
      </span>
      <span className="absolute left-0 h-px w-8 bg-teal sm:w-14" style={{ bottom: at(REACH) }}>
        <span className="num absolute top-1 left-2 text-[11px] leading-tight whitespace-nowrap text-mut sm:left-3"><b className="font-medium text-teal">{shown(REACH)}</b><span className="max-sm:hidden"> {u}</span><br /><span className="max-sm:hidden">{tr("hero.reach")}</span></span>
      </span>
    </div>
  );
}

export function Hero({ s, onTab, onMilestone, ready }: { s: Summary; onTab: (t: "saisons" | "radar" | "terrain") => void; onMilestone: (m: Milestone) => void; ready: boolean }) {
  const still = useReducedMotion(), { tr, num, day, ord } = useI18n();
  const mx = useMotionValue(0), my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 60, damping: 18 }), y = useSpring(my, { stiffness: 60, damping: 18 });
  const x1 = useTransform(x, (v) => v * 14), x2 = useTransform(x, (v) => v * 26), x3 = useTransform(x, (v) => v * 40), dy = useTransform(y, (v) => v * 12);
  useEffect(() => {
    if (still || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const f = (e: PointerEvent) => { if (scrollY > innerHeight) return; mx.set(e.clientX / innerWidth - 0.5); my.set(e.clientY / innerHeight - 0.5); };
    addEventListener("pointermove", f, { passive: true });
    return () => removeEventListener("pointermove", f);
  }, [still, mx, my]);

  const facts: [string, string, string?][] = [[num(s.total / s.games, 2), tr("hero.perGame")], [String(s.record), tr("hero.record"), "text-orange"], [String(s.streak), tr("hero.streak")], [String(s.threes), tr("hero.threes"), "text-rose"]];
  return (
    <section className="relative isolate flex min-h-[calc(100svh-61px)] flex-col overflow-hidden" aria-labelledby="titre">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        {([["#00B2A9", 0, x1], ["#EF426F", 28, x2], ["#FF8200", 56, x3]] as const).map(([c, o, mvx], i) => (
          <motion.div key={c} className="absolute inset-0" style={{ x: mvx, y: dy }}>
            <motion.div className="absolute top-1/2 left-1/2 h-2 w-[170vmax] origin-center opacity-80" style={{ background: c, marginLeft: "-85vmax", marginTop: o - 40, rotate: -32 }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.7, delay: i * 0.08, ease: EASE }} />
          </motion.div>
        ))}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#090b0ee6_0%,#090b0ed0_70%,#090b0e66_100%)] sm:bg-[linear-gradient(90deg,#090b0ee0_0%,#090b0ec4_42%,transparent_72%)]" />
      </div>
      <LaserRule />
      <div className="flex w-full max-w-[1400px] grow flex-col justify-center gap-5 py-8 pr-4 pl-18 sm:gap-6 sm:pr-10 sm:pl-36">
        <h1 id="titre" className="text-[clamp(34px,min(7.2vw,11svh),104px)] leading-none! font-bold">Wemby <span className="text-teal">{"//"}</span> <span className="whitespace-nowrap">No-fly zone</span></h1>
        <div className="flex flex-wrap items-end gap-x-12 gap-y-5">
          <div>
            <Odometer value={s.total} />
            <p className="mt-2 text-lg font-medium sm:text-xl">{tr("hero.caption", { n: s.games })}</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-4 xl:grid-cols-1 xl:pb-2">
            {facts.map(([v, l, c]) => <div key={l} className="flex flex-col-reverse xl:flex-row-reverse xl:items-baseline xl:justify-end xl:gap-4"><dt className="text-sm leading-snug text-mut">{l}</dt><dd className={`num text-2xl font-medium xl:w-20 ${c ?? ""}`}>{v}</dd></div>)}
          </dl>
        </div>
        <div className="flex flex-wrap gap-2.5 max-sm:grid max-sm:grid-cols-2">
          <button className="btn btn-on min-h-12 max-sm:col-span-2" onClick={() => onTab("saisons")}><LayoutGrid size={18} aria-hidden="true" />{tr("hero.explore")}</button>
          <button className="btn min-h-12 bg-bg/80 whitespace-nowrap max-sm:px-2" onClick={() => onTab("radar")}><Crosshair size={18} className="max-sm:hidden" aria-hidden="true" /><span className="sm:hidden">{tr("hero.simShort")}</span><span className="max-sm:hidden">{tr("hero.sim")}</span></button>
          <button className="btn min-h-12 bg-bg/80 whitespace-nowrap max-sm:px-2 max-[359px]:text-[13px]" onClick={() => onTab("terrain")}><Play size={18} className="max-sm:hidden" aria-hidden="true" />{tr("hero.videos")}</button>
        </div>
        <ol className="-mr-4 flex overflow-x-auto pt-2 pr-4 [scrollbar-width:none] sm:mr-0 sm:max-w-3xl sm:pr-0" aria-label={tr("hero.milestones")}>
          {s.milestones.map((m) => (
            <li key={m.n} className="min-w-36 flex-1">
              <button disabled={!ready} onClick={() => onMilestone(m)} className="group relative w-full border-t border-dim pt-3 pr-3 text-left text-[13px] leading-snug text-mut">
                <span className="absolute -top-[5px] left-0 size-[9px] rounded-full bg-orange transition-transform duration-200 group-hover:scale-150" />
                <b className="block font-disp text-lg font-medium text-ink uppercase group-hover:underline">{tr("hero.milestone", { n: ord(m.n, true) })}</b>
                {day(m.date)}<br />{m.victimName ? tr("hero.on", { name: m.victimName }) : tr("common.against", { team: m.opponent })}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
