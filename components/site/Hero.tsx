"use client";
import { motion, type MotionValue, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type Variants } from "framer-motion";
import { Crosshair, LayoutGrid, Play } from "lucide-react";
import { useEffect } from "react";
import { COURT } from "@/lib/court";
import type { Milestone, Summary } from "@/lib/types";
import { useI18n } from "./i18n";
import { Action, EASE, Face, Tilt } from "./ui";

const GROUP: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.11, delayChildren: 0.15 } } };
const ITEM: Variants = { hidden: { opacity: 0, y: 34 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 110, damping: 17 } } };

/** Panneau d'aréna : chaque chiffre a sa tuile, qui bascule en place pendant que le rouleau tourne */
function Odometer({ value }: { value: number }) {
  return (
    <div className="big flex justify-center gap-[0.09em] text-[clamp(84px,min(12vw,15svh),160px)] leading-none! font-bold!" style={{ perspective: 900 }}>
      <span className="sr-only">{value}</span>
      {String(value).split("").map((c, i) => (
        <motion.span key={i} aria-hidden="true" className="led relative block overflow-hidden rounded-[0.09em] border border-white/20 px-[0.13em] py-[0.07em]" initial={{ rotateX: -95, y: -40, opacity: 0 }} animate={{ rotateX: 0, y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 130, damping: 11, delay: 0.35 + i * 0.13 }}>
          <span className="block h-[1em] w-[0.5em] overflow-hidden text-center">
            {/* 22 chiffres : le ressort dépasse sa cible avant de se caler */}
            <motion.span className="block" initial={{ y: "0em" }} animate={{ y: `${-(+c + 10)}em` }} transition={{ type: "spring", stiffness: 34, damping: 8.5, mass: 1.1, delay: 0.45 + i * 0.2 }}>
              {Array.from({ length: 22 }, (_, n) => <span key={n} className="block h-[1em] leading-none">{n % 10}</span>)}
            </motion.span>
          </span>
          {/* Reflet du verre et charnière */}
          <span className="absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-white/14 to-white/2" />
          <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-px bg-black/70 shadow-[0_1px_0_#ffffff1a]" />
        </motion.span>
      ))}
    </div>
  );
}

const RULE = 4, RIM = 3.05, REACH = 3.96;
/** Règle de 0 à 4 m (13 pieds en anglais) ; la jauge monte jusqu'à l'atteinte de Wembanyama */
function LaserRule() {
  const { lang, tr, num } = useI18n(), feet = lang === "en", unit = feet ? 0.3048 : 1, u = feet ? "ft" : "m", at = (m: number) => `${(m / RULE) * 100}%`;
  const ticks = feet ? Array.from({ length: 27 }, (_, i) => i / 2) : Array.from({ length: 41 }, (_, i) => i / 10), shown = (v: number) => `${num(v / unit, feet ? 0 : 2)} ${u}`;
  const rise = { duration: 2, delay: 0.3, ease: EASE };
  const mark = (m: number, label: string, color: string, delay: number) => (
    <motion.span className="absolute left-2 flex items-center gap-1.5 sm:gap-2" style={{ bottom: at(m), y: "50%" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay }}>
      <i className={`h-px w-3 sm:w-7 ${color}`} /><span className="num text-[11px] leading-tight whitespace-nowrap text-mut sm:text-[13px]"><b className={`font-medium ${m === REACH ? "text-teal" : "text-ink"}`}>{shown(m)}</b><span className="block font-sans text-[11px] [word-spacing:0] max-lg:hidden">{label}</span></span>
    </motion.span>
  );
  return (
    <div className="absolute top-9 bottom-9 left-4 w-9 sm:left-6 sm:w-16" role="img" aria-label={tr("hero.ruler")}>
      <div className="absolute inset-y-0 left-0 w-px bg-dim" />
      {ticks.map((m) => {
        const full = m % (feet ? 2 : 1) === 0, half = m % (feet ? 1 : 0.5) === 0;
        return (
          <span key={m} className={`absolute left-0 h-px bg-dim ${full ? "w-4" : half ? "w-2.5" : "w-1.5"}`} style={{ bottom: at(m * unit) }}>
            {full && m * unit < 2.9 && <span className="num absolute -top-2 left-5 text-[11px] whitespace-nowrap text-mut">{m} {u}</span>}
          </span>
        );
      })}
      <div className="absolute bottom-0 left-0 w-0 overflow-visible" style={{ height: at(REACH) }}>
        <motion.div className="absolute inset-y-0 left-[-1.5px] w-[3px] origin-bottom rounded bg-linear-to-t from-teal/20 to-teal shadow-[0_0_16px_2px_#00B2A999]" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={rise} />
        {/* Le point suit le sommet de la jauge */}
        <motion.div className="absolute inset-y-0 left-0" initial={{ y: "100%" }} animate={{ y: "0%" }} transition={rise}>
          <span className="absolute -top-[6px] -left-[6px] size-3 rounded-full bg-white text-teal shadow-[0_0_18px_5px_#00B2A9]"><i className="onde" /></span>
        </motion.div>
      </div>
      {mark(RIM, tr("hero.rim"), "bg-ink", 1.3)}
      {mark(REACH, tr("hero.reach"), "bg-teal", 1.9)}
    </div>
  );
}

const RIBBONS = [["0,178,169", 26, 0.1], ["239,66,111", 46, 0.17], ["255,130,0", 70, 0.25]] as const;
function Ribbon({ i, x, y, scroll }: { i: number; x: MotionValue<number>; y: MotionValue<number>; scroll: MotionValue<number> }) {
  const [rgb, depth, drift] = RIBBONS[i];
  const dx = useTransform(() => x.get() * depth + scroll.get() * drift), dy = useTransform(() => y.get() * depth * 0.6 - scroll.get() * drift * 0.5);
  return (
    <motion.div style={{ x: dx, y: dy }}>
      <motion.div className="relative h-[clamp(58px,8.6vw,128px)] origin-left overflow-hidden" style={{ background: `linear-gradient(90deg, rgb(${rgb},0) 27%, rgb(${rgb},.32) 42%, rgb(${rgb},.9) 60%, rgb(${rgb}) 100%)` }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.1, delay: i * 0.12, ease: EASE }}>
        <div className="absolute inset-0 bg-linear-to-b from-white/18 via-transparent to-black/28" />
        <div className="lueur absolute inset-y-0 left-1/4 w-1/2 bg-linear-to-r from-transparent via-white/22 to-transparent" style={{ animationDelay: `${i * 0.35}s` }} />
      </motion.div>
    </motion.div>
  );
}

/** Tracés d'architecte : terrain vu de dessus, panneau vu de face */
function Blueprint() {
  const draw = (delay: number) => ({ initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: 2.4, delay, ease: "easeInOut" as const } });
  return (
    <svg viewBox="0 0 1400 720" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" fill="none" stroke="#C4CED4" strokeOpacity=".2" strokeWidth="1.3">
      <motion.path d={COURT} transform="matrix(0 1.2 1.2 0 112 370)" {...draw(0.1)} />
      <motion.path d={COURT} transform="matrix(0 1.2 -1.2 0 1288 370)" {...draw(0.1)} />
      <g strokeOpacity=".3" transform="translate(-245 -20) scale(1.35)">
        <motion.path d="M440 36H960V340H440ZM452 48H948V328H452ZM612 168H788V300H612Z" {...draw(0.3)} />
        <motion.path d="M636 340H764M636 340A64 13 0 0 0 764 340A64 13 0 0 0 636 340M640 346L664 440M668 351L688 446M700 353V448M732 351L712 446M760 346L736 440M640 346L688 446M760 346L712 446M668 351L736 440M732 351L664 440M664 440L688 446H712L736 440M560 340L640 720M840 340L760 720" {...draw(0.6)} />
      </g>
    </svg>
  );
}

export function Hero({ s, portraits, onTab, onMilestone, ready }: { s: Summary; portraits: string; onTab: (t: "saisons" | "radar" | "terrain") => void; onMilestone: (m: Milestone) => void; ready: boolean }) {
  const still = useReducedMotion(), { tr, num, day, ord } = useI18n();
  const mx = useMotionValue(0), my = useMotionValue(0), top = useMotionValue(0), { scrollY } = useScroll();
  const x = useSpring(mx, { stiffness: 60, damping: 18 }), y = useSpring(my, { stiffness: 60, damping: 18 }), scroll = useSpring(top, { stiffness: 120, damping: 28 });
  const bx = useTransform(x, (v) => v * -16), by = useTransform(y, (v) => v * -10);
  useEffect(() => {
    if (still) return;
    const off = scrollY.on("change", (v) => top.set(Math.min(v, 1200)));
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return off;
    const f = (e: PointerEvent) => { if (window.scrollY > innerHeight) return; mx.set(e.clientX / innerWidth - 0.5); my.set(e.clientY / innerHeight - 0.5); };
    addEventListener("pointermove", f, { passive: true });
    return () => { off(); removeEventListener("pointermove", f); };
  }, [still, mx, my, top, scrollY]);

  const facts: [string, string, string?][] = [[num(s.total / s.games, 2), tr("hero.perGame"), "text-teal"], [String(s.record), tr("hero.record"), "text-orange"], [String(s.streak), tr("hero.streak")], [String(s.threes), tr("hero.threes"), "text-rose"]];
  return (
    <section className="relative isolate flex min-h-[calc(100svh-65px)] flex-col overflow-hidden bg-bg" aria-labelledby="titre">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_-8%,#00B2A94d,transparent_70%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] bg-size-[56px_56px] opacity-[0.04]" />
        <div className="absolute top-1/2 left-1/2 w-[200vmax] -translate-1/2 -rotate-45 sm:ml-[7vw]">{RIBBONS.map((_, i) => <Ribbon key={i} i={i} x={x} y={y} scroll={scroll} />)}</div>
        <motion.div className="absolute -inset-4" style={{ x: bx, y: by }}><Blueprint /></motion.div>
        {/* Assombrit la zone de lecture, puis le bas de l'écran */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_46%_38%_at_50%_64%,#07090ce0,#07090c99_55%,transparent)] max-sm:bg-[linear-gradient(#07090c66,#07090cd9_45%)]" />
        <div className="absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-bg via-bg/75 to-transparent" />
      </div>
      <LaserRule />
      <motion.div className="mx-auto flex w-full max-w-[1440px] grow flex-col items-center justify-center gap-5 py-6 pr-4 pl-18 text-center sm:px-24 lg:gap-[clamp(12px,2.2svh,26px)] lg:px-32" variants={GROUP} initial="hidden" animate="show">
        <h1 id="titre" className="text-[clamp(46px,min(9.4vw,13svh),136px)] leading-[0.98]! font-bold tracking-[-0.01em] whitespace-nowrap [text-shadow:0_6px_30px_#07090cb3]">
          <motion.span className="block" variants={ITEM}>Wemby {"//"}</motion.span> <motion.span className="block" variants={ITEM}>No-fly zone</motion.span>
        </h1>
        <motion.div variants={ITEM}>
          <Odometer value={s.total} />
          <p className="mt-3 text-base font-medium sm:text-lg">{tr("hero.caption", { n: s.games })}</p>
        </motion.div>
        <motion.dl variants={ITEM} className="grid grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:flex-wrap sm:justify-center sm:gap-x-7 sm:gap-y-2">
          {facts.map(([v, l, c]) => <div key={l} className="flex flex-row-reverse items-baseline justify-end gap-2 max-sm:flex-col-reverse max-sm:items-center max-sm:justify-end max-sm:gap-0.5"><dt className="text-[13px] leading-snug text-ink/80">{l}</dt><dd className={`num text-xl font-semibold ${c ?? ""}`}>{v}</dd></div>)}
        </motion.dl>
        <motion.div variants={ITEM} className="flex flex-wrap justify-center gap-3 max-sm:grid max-sm:w-full max-sm:grid-cols-2 max-sm:gap-2.5">
          <Action className="btn-on min-h-12 px-6 max-sm:col-span-2" onClick={() => onTab("saisons")}><LayoutGrid size={18} aria-hidden="true" />{tr("hero.explore")}</Action>
          <Action className="min-h-12 bg-card/90 whitespace-nowrap max-sm:px-2" onClick={() => onTab("radar")}><Crosshair size={18} className="max-sm:hidden" aria-hidden="true" /><span className="sm:hidden">{tr("hero.simShort")}</span><span className="max-sm:hidden">{tr("hero.sim")}</span></Action>
          <Action className="min-h-12 bg-card/90 whitespace-nowrap max-sm:px-2 max-[359px]:text-[13px]" onClick={() => onTab("terrain")}><Play size={18} className="max-sm:hidden" aria-hidden="true" />{tr("hero.videos")}</Action>
        </motion.div>
        <motion.div variants={ITEM} className="relative w-full pt-4 lg:w-[calc(100%+5rem)]">
          <motion.div aria-hidden="true" className="absolute inset-x-0 top-[5px] h-px origin-left bg-linear-to-r from-orange via-orange/60 to-orange/10" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.4, delay: 1, ease: EASE }} />
          <ol className="-mr-4 flex snap-x gap-3 overflow-x-auto pr-4 pb-2 [scrollbar-width:none] lg:mr-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:pr-0" aria-label={tr("hero.milestones")}>
            {s.milestones.map((m) => (
              <li key={m.n} className="w-64 shrink-0 snap-start lg:w-auto">
                <Tilt className="h-full overflow-hidden">
                  <button disabled={!ready} onClick={() => onMilestone(m)} className="group relative flex h-full w-full items-center gap-3 p-2.5 text-left">
                    <Face name={m.victimName ?? "Victor Wembanyama"} model={portraits} size={48} />
                    <span aria-hidden="true" className="absolute bottom-2 left-11 grid size-5 place-items-center rounded-full border border-bg bg-orange text-bg"><Play size={9} fill="currentColor" /></span>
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
