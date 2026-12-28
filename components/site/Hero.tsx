"use client";
import { motion, type MotionValue, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type Variants } from "framer-motion";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { useEffect } from "react";
import type { HeroImage, Summary } from "@/lib/types";
import { useI18n } from "./i18n";
import { EASE } from "./ui";

const GROUP: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.11, delayChildren: 0.15 } } };
const ITEM: Variants = { hidden: { opacity: 0, y: 34 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 110, damping: 17 } } };

/** Compteur à volets : une tuile sombre par chiffre, charnière au milieu et ergots sur les côtés. Cotes en unités de maquette (`.scene`). */
function Odometer({ value }: { value: number }) {
  return (
    <div className="flex justify-center gap-[calc(9*var(--u))]" style={{ perspective: 900 }}>
      <span className="sr-only">{value}</span>
      {String(value).split("").map((c, i) => (
        <motion.span key={i} aria-hidden="true" className="volet relative grid h-[calc(97*var(--u))] w-[calc(65*var(--u))] place-items-center overflow-hidden rounded-[calc(8*var(--u))] font-sans text-[calc(92*var(--u))] leading-none font-semibold tabular-nums" initial={{ rotateX: -95, y: -40, opacity: 0 }} animate={{ rotateX: 0, y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 130, damping: 11, delay: 0.35 + i * 0.13 }}>
          <span className="block h-[1em] w-full overflow-hidden text-center">
            {/* 22 chiffres : le ressort dépasse sa cible avant de se caler */}
            <motion.span className="block" initial={{ y: "0em" }} animate={{ y: `${-(+c + 10)}em` }} transition={{ type: "spring", stiffness: 34, damping: 8.5, mass: 1.1, delay: 0.45 + i * 0.2 }}>
              {Array.from({ length: 22 }, (_, n) => <span key={n} className="block h-[1em] bg-linear-to-b from-[#f7f7f7] to-[#c6c8ca] bg-clip-text leading-none text-transparent">{n % 10}</span>)}
            </motion.span>
          </span>
          <span className="absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-transparent to-black/20" />
          <span className="absolute inset-x-0 top-1/2 h-[max(1.5px,calc(1.6*var(--u)))] -translate-y-1/2 bg-[#0c0c0d] shadow-[0_1px_0_#ffffff1f]" />
          {["left-0 rounded-r-[2px]", "right-0 rounded-l-[2px]"].map((side) => <span key={side} className={`absolute top-1/2 h-[calc(16*var(--u))] w-[calc(5*var(--u))] -translate-y-1/2 border border-black bg-linear-to-b from-[#5a5b5d] to-[#232425] ${side}`} />)}
        </motion.span>
      ))}
    </div>
  );
}

/** Zone du joueur, centrée sur le texte : sur téléphone, la règle décale tout vers la droite */
const STAGE = "right-4 left-18 sm:inset-x-0";
/** Cadre vertical de la règle : 0 m en bas, 4 m en haut */
const FRAME = "top-[max(36px,6.5%)] bottom-9 max-sm:top-10 max-sm:bottom-auto max-sm:h-[570px]";
const RULE = 4, RIM = 3.05, REACH = 3.96;
/** Règle de 0 à 4 m (13 pieds en anglais) ; la jauge monte jusqu'à l'atteinte de Wembanyama */
function LaserRule() {
  const { lang, tr, num } = useI18n(), feet = lang === "en", unit = feet ? 0.3048 : 1, u = feet ? "ft" : "m", at = (m: number) => `${(m / RULE) * 100}%`;
  const ticks = feet ? Array.from({ length: 27 }, (_, i) => i / 2) : Array.from({ length: 41 }, (_, i) => i / 10), shown = (v: number) => `${num(v / unit, feet ? 0 : 2)} ${u}`;
  const rise = { duration: 2, delay: 0.3, ease: EASE };
  const mark = (m: number, label: string, color: string, delay: number) => (
    <motion.span className="absolute left-2 flex items-center gap-1.5 sm:gap-2" style={{ bottom: at(m), y: "50%" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay }}>
      <i className={`h-px w-3 sm:w-7 ${color}`} /><span className="num rounded-md border border-white/15 bg-bg/85 px-1.5 py-0.5 text-[11px] leading-tight whitespace-nowrap text-ink/80 sm:text-[13px]"><b className={`font-medium ${m === REACH ? "text-teal" : "text-ink"}`}>{shown(m)}</b><span className="block font-sans text-[11px] [word-spacing:0] max-lg:hidden">{label}</span></span>
    </motion.span>
  );
  return (
    <div className={`absolute left-4 w-9 sm:left-6 sm:w-16 ${FRAME}`} role="img" aria-label={tr("hero.ruler")}>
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

/* Parallaxe : le terrain bouge peu, les rubans davantage, le joueur le plus (en pixels, souris d'un bord à l'autre) */
const DEPTH = { court: 10, ribbons: 34, player: 40 };
const RIBBONS = [["0,178,169", 0.1], ["239,66,111", 0.15], ["255,130,0", 0.2]] as const;
function Ribbon({ i, scroll }: { i: number; scroll: MotionValue<number> }) {
  const [rgb, drift] = RIBBONS[i], x = useTransform(scroll, (v) => v * drift);
  return (
    <motion.div style={{ x }}>
      <motion.div className="relative h-[clamp(46px,6.4vw,104px)] origin-left overflow-hidden" style={{ background: `linear-gradient(90deg, rgb(${rgb},.35) 22%, rgb(${rgb},.92) 40%, rgb(${rgb},.92) 58%, rgb(${rgb},.3) 80%)` }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.1, delay: i * 0.12, ease: EASE }}>
        <div className="absolute inset-0 bg-linear-to-b from-white/18 via-transparent to-black/28" />
        <div className="lueur absolute inset-y-0 left-1/4 w-1/2 bg-linear-to-r from-transparent via-white/22 to-transparent" style={{ animationDelay: `${i * 0.35}s` }} />
      </motion.div>
    </motion.div>
  );
}

const draw = (delay: number) => ({ initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: 2.4, delay, ease: "easeInOut" as const } });

/**
 * Demi-terrain vu de dessus, relevé sur la maquette (1 unité = 1 px de la maquette, ligne de fond à gauche).
 * Chaque moitié est calée sur son bord de page ; celle de droite est le miroir de celle de gauche.
 */
const HALF = [
  "M175.7 108H45.7V597H175.7A253.8 253.8 0 0 0 175.7 108", // ligne de fond et ligne à 3 points
  "M45.7 271H266.3V442H45.7M45.7 232H55M45.7 473.5H55", // raquette et repères de la ligne de fond
  "M252 289A63.7 63.7 0 0 1 266.3 287.3A63.7 63.7 0 0 1 266.3 414.7A63.7 63.7 0 0 1 252 413", // cercle des lancers, côté plein
  "M115.7 271V262M127.7 271V262M165.3 271V262M203 271V262M115.7 442V451M127.7 442V451M165.3 442V451M203 442V451M201 299.5V308M201 394.5V403", // repères de placement
  "M82 309.7H89A41.3 41.3 0 0 1 89 392.3H82M79.5 321V381M79.5 351H86.3", // zone sans charge et planche
  "M86.3 351A10 10 0 0 1 106.3 351A10 10 0 0 1 86.3 351", // arceau
];
const HalfCourt = ({ side }: { side: "left" | "right" }) => (
  <svg viewBox="0 0 400 680" className={`terrain absolute ${side === "left" ? "left-0" : "right-0 -scale-x-100"}`} fill="none" stroke="#C4CED4" strokeOpacity=".24" strokeWidth="1.5">
    {HALF.map((d, i) => <motion.path key={d} d={d} {...draw(0.1 + i * 0.12)} />)}
    <motion.path d="M241 292.6A63.7 63.7 0 0 0 241 409.4" strokeDasharray="10 9.4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 1.6 }} />
  </svg>
);

/** Photo : la tête reste devant la première ligne du titre, le buste passe derrière la seconde (voir `.joueur`). Le bas s'efface sous le compteur. */
function Player({ photo, x, y }: { photo: HeroImage; x: MotionValue<number>; y: MotionValue<number> }) {
  return (
    <motion.div className="joueur absolute left-1/2" style={{ x, y }}>
      <motion.div className="h-full drop-shadow-[0_0_1px_#ffffff80] drop-shadow-[0_0_26px_#00B2A966]" initial={{ y: 150, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 70, damping: 13, delay: 0.35 }}>
        <Image src={photo.src} width={photo.width} height={photo.height} alt="Victor Wembanyama" preload sizes="80vh" className="h-full w-auto max-w-none -translate-x-[46%] [mask-image:linear-gradient(to_bottom,black_66%,transparent_98%)]" />
      </motion.div>
    </motion.div>
  );
}

export function Hero({ s, photo, onScroll }: { s: Summary; photo: HeroImage | null; onScroll: () => void }) {
  const still = useReducedMotion(), { tr } = useI18n();
  const mx = useMotionValue(0), my = useMotionValue(0), top = useMotionValue(0), { scrollY } = useScroll();
  const x = useSpring(mx, { stiffness: 60, damping: 18 }), y = useSpring(my, { stiffness: 60, damping: 18 }), scroll = useSpring(top, { stiffness: 120, damping: 28 });
  // Au défilement, chaque plan s'éloigne aussi à sa propre vitesse.
  const bx = useTransform(x, (v) => v * DEPTH.court), by = useTransform(() => y.get() * DEPTH.court * 0.5 + scroll.get() * 0.12);
  const rx = useTransform(x, (v) => v * DEPTH.ribbons), ry = useTransform(() => y.get() * DEPTH.ribbons * 0.6 + scroll.get() * 0.05);
  const px = useTransform(x, (v) => v * DEPTH.player), py = useTransform(() => y.get() * DEPTH.player * 0.2 - scroll.get() * 0.1);
  useEffect(() => {
    if (still) return;
    const off = scrollY.on("change", (v) => top.set(Math.min(v, 1200)));
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return off;
    const f = (e: PointerEvent) => { if (window.scrollY > innerHeight) return; mx.set(e.clientX / innerWidth - 0.5); my.set(e.clientY / innerHeight - 0.5); };
    addEventListener("pointermove", f, { passive: true });
    return () => { off(); removeEventListener("pointermove", f); };
  }, [still, mx, my, top, scrollY]);

  return (
    <section className="scene relative isolate overflow-hidden bg-bg" aria-labelledby="titre">
      <div className="pointer-events-none absolute inset-0 -z-30">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_-8%,#00B2A94d,transparent_70%),radial-gradient(ellipse_40%_45%_at_0%_100%,#EF426F1f,transparent)]" />
        <div className="absolute inset-0 bg-[linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] bg-size-[56px_56px] opacity-[0.05]" />
        {/* Plan arrière */}
        <motion.div aria-hidden="true" className="absolute inset-0" style={{ x: bx, y: by }}><HalfCourt side="left" /><HalfCourt side="right" /></motion.div>
        {/* Plan intermédiaire : « screen » laisse voir le terrain à travers les rubans */}
        <motion.div aria-hidden="true" className="absolute inset-0 mix-blend-screen" style={{ x: rx, y: ry }}><div className="absolute top-[42%] left-1/2 grid w-[200vmax] -translate-1/2 rotate-[24deg] gap-[clamp(6px,0.9vw,14px)]">{RIBBONS.map((_, i) => <Ribbon key={i} i={i} scroll={scroll} />)}</div></motion.div>
      </div>
      {/* Plan avant : entre les deux lignes du titre */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        {photo && <div className={`absolute inset-y-0 ${STAGE} ${photo.cutout ? "" : "mix-blend-lighten"}`}><Player photo={photo} x={px} y={py} /></div>}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-bg via-bg/75 to-transparent" />
      </div>
      <LaserRule />
      <motion.div className={`absolute inset-y-0 text-center ${STAGE}`} variants={GROUP} initial="hidden" animate="show">
        <h1 id="titre" className="titre absolute inset-x-0 font-[640] whitespace-nowrap text-white">
          {["Wemby //", "No-fly zone"].map((l, i) => <motion.span key={l} className={`block ${i ? "" : "relative -z-20"}`} variants={ITEM}>{l}{!i && " "}</motion.span>)}
        </h1>
        <motion.div className="compteur absolute inset-x-0" variants={ITEM}>
          <Odometer value={s.total} />
          {/* La marge gauche compense l'espacement qui suit la dernière lettre : le mot reste centré. */}
          <p className="mt-[calc(10*var(--u))] pl-[0.35em] text-[15px] font-medium tracking-[0.35em] uppercase [text-shadow:0_1px_8px_#07090c]">{tr("hero.blocks")}</p>
        </motion.div>
        <motion.div className="absolute inset-x-0 bottom-4 flex justify-center" variants={ITEM}>
          <button aria-label={tr("hero.scroll")} onClick={onScroll} className="grid size-11 place-items-center rounded-full text-ink/60 transition-colors duration-200 hover:text-ink">
            <motion.span aria-hidden="true" animate={{ y: [0, 6, 0] }} transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}><ChevronDown size={24} strokeWidth={1.5} /></motion.span>
          </button>
        </motion.div>
      </motion.div>
    </section>
  );
}
