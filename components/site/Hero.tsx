"use client";
import { motion, type MotionValue, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type Variants } from "framer-motion";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { useEffect } from "react";
import { COURT } from "@/lib/court";
import type { HeroImage, Summary } from "@/lib/types";
import { useI18n } from "./i18n";
import { EASE } from "./ui";

const GROUP: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.11, delayChildren: 0.15 } } };
const ITEM: Variants = { hidden: { opacity: 0, y: 34 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 110, damping: 17 } } };

/** Panneau d'aréna : chaque chiffre a sa tuile, qui bascule en place pendant que le rouleau tourne */
function Odometer({ value }: { value: number }) {
  return (
    <div className="big flex justify-center gap-[0.09em] text-[clamp(50px,min(8vw,7svh),100px)] max-sm:text-[64px] leading-none! font-bold!" style={{ perspective: 900 }}>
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

/** Zone du panneau et du joueur, centrée sur le texte : sur téléphone, la règle décale tout vers la droite */
const STAGE = "right-4 left-18 sm:inset-x-0";
/** Cadre vertical commun à la règle, au panneau et au joueur : 0 m en bas, 4 m en haut */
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

/* Parallaxe : le panneau bouge peu, les rubans davantage, le joueur le plus (en pixels, souris d'un bord à l'autre) */
const DEPTH = { board: 10, ribbons: 34, player: 78 };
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

/** Tracés d'architecte : terrain vu de dessus */
const Blueprint = () => (
  <svg viewBox="0 0 1400 720" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" fill="none" stroke="#C4CED4" strokeOpacity=".13" strokeWidth="1.3">
    <motion.path d={COURT} transform="matrix(0 1.2 1.2 0 112 370)" {...draw(0.1)} />
    <motion.path d={COURT} transform="matrix(0 1.2 -1.2 0 1288 370)" {...draw(0.1)} />
  </svg>
);

/**
 * Panneau NBA de face, à l'échelle de la règle : 1 unité = 1 cm et la hauteur du dessin vaut 4 m.
 * Panneau de 183 × 107 cm, arceau de 46 cm à 305 cm du sol, donc à y = 95.
 * Vu légèrement de côté, comme sur la photo du match : arceau 7 cm à gauche de l'axe du panneau, scène décalée de 28 cm pour rester centrée.
 */
const Board = () => (
  <svg viewBox="-122 0 300 400" className="absolute left-1/2 h-full w-auto max-w-none -translate-x-1/2 overflow-visible opacity-[0.16]" fill="none" stroke="#fff" strokeWidth="1.1" strokeLinejoin="round" strokeLinecap="round">
    <rect x="-91.5" y="3" width="183" height="107" rx="3" fill="#00B2A9" fillOpacity=".22" stroke="none" />
    <motion.path d="M-88.5 3H88.5A3 3 0 0 1 91.5 6V107A3 3 0 0 1 88.5 110H-88.5A3 3 0 0 1 -91.5 107V6A3 3 0 0 1 -88.5 3ZM-86 8.5H86V104.5H-86ZM-30.5 44H30.5V89H-30.5ZM-27.5 47H27.5V86H-27.5Z" {...draw(0.3)} />
    <motion.path d="M-86 8.5L-30.5 44M86 8.5L30.5 44M-91.5 78H-95V114H-60M91.5 78H95V114H60" stroke="#00B2A9" strokeWidth="1.6" {...draw(0.6)} />
    <motion.path d="M-23 95A23 4.6 0 0 0 23 95A23 4.6 0 0 0 -23 95M-8 89V93H8V89" transform="translate(-7 0)" stroke="#7FF5EE" strokeWidth="2.6" {...draw(0.5)} />
    <motion.path d="M-23 96L-12 136M-12 98.9L-3 138M0 99.6L6 138M12 98.9L12 136M23 96L12 136M12 98.9L-3 138M0 99.6L-12 136M-12 98.9L-12 136M23 96L6 138M-23 96L-3 138M-12 136L-3 138H6L12 136" transform="translate(-7 0)" strokeWidth=".9" {...draw(0.8)} />
  </svg>
);

/** Photo : taille et place mesurées sur la photo du match, par rapport au panneau et à l'arceau. Le bas s'efface sous le titre. Un fond sombre disparaît dans la page ; un détourage garde ses vraies couleurs. */
function Player({ photo, x, y }: { photo: HeroImage; x: MotionValue<number>; y: MotionValue<number> }) {
  return (
    <motion.div className="absolute top-0 left-1/2 h-[87.3%]" style={{ x, y }}>
      <motion.div className="h-full drop-shadow-[0_0_1px_#ffffff80] drop-shadow-[0_0_26px_#00B2A966]" initial={{ y: 150, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 70, damping: 13, delay: 0.35 }}>
        <Image src={photo.src} width={photo.width} height={photo.height} alt="Victor Wembanyama" preload sizes="80vh" className="h-full w-auto max-w-none -translate-x-[42.8%] [mask-image:linear-gradient(to_bottom,black_72%,transparent_100%)]" />
      </motion.div>
    </motion.div>
  );
}

export function Hero({ s, photo, onScroll }: { s: Summary; photo: HeroImage | null; onScroll: () => void }) {
  const still = useReducedMotion(), { tr } = useI18n();
  const mx = useMotionValue(0), my = useMotionValue(0), top = useMotionValue(0), { scrollY } = useScroll();
  const x = useSpring(mx, { stiffness: 60, damping: 18 }), y = useSpring(my, { stiffness: 60, damping: 18 }), scroll = useSpring(top, { stiffness: 120, damping: 28 });
  // Au défilement, chaque plan s'éloigne aussi à sa propre vitesse.
  const bx = useTransform(x, (v) => v * DEPTH.board), by = useTransform(() => y.get() * DEPTH.board * 0.5 + scroll.get() * 0.12);
  const rx = useTransform(x, (v) => v * DEPTH.ribbons), ry = useTransform(() => y.get() * DEPTH.ribbons * 0.6 + scroll.get() * 0.05);
  const px = useTransform(x, (v) => v * DEPTH.player), py = useTransform(() => y.get() * DEPTH.player * 0.4 - scroll.get() * 0.1);
  useEffect(() => {
    if (still) return;
    const off = scrollY.on("change", (v) => top.set(Math.min(v, 1200)));
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return off;
    const f = (e: PointerEvent) => { if (window.scrollY > innerHeight) return; mx.set(e.clientX / innerWidth - 0.5); my.set(e.clientY / innerHeight - 0.5); };
    addEventListener("pointermove", f, { passive: true });
    return () => { off(); removeEventListener("pointermove", f); };
  }, [still, mx, my, top, scrollY]);

  return (
    <section className="relative isolate flex min-h-[calc(100svh-65px)] flex-col overflow-hidden bg-bg" aria-labelledby="titre">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_-8%,#00B2A94d,transparent_70%),radial-gradient(ellipse_40%_45%_at_0%_100%,#EF426F1f,transparent)]" />
        <div className="absolute inset-0 bg-[linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] bg-size-[56px_56px] opacity-[0.04]" />
        {/* Plan arrière. Même cadre vertical que la règle : l'arceau tombe sur le repère 3,05 m. */}
        <motion.div aria-hidden="true" className="absolute inset-0" style={{ x: bx, y: by }}><Blueprint /></motion.div>
        <span aria-hidden="true" className={`absolute right-[calc(50%+11svh)] left-36 max-lg:hidden ${FRAME}`}><i className="absolute inset-x-0 border-t border-dashed border-ink/25" style={{ bottom: `${(RIM / RULE) * 100}%` }} /></span>
        <motion.div aria-hidden="true" className={`absolute ${FRAME} ${STAGE}`} style={{ x: bx, y: by }}><Board /></motion.div>
        {/* Plan intermédiaire : « screen » laisse voir les tracés du panneau à travers les rubans */}
        <motion.div aria-hidden="true" className="absolute inset-0 mix-blend-screen" style={{ x: rx, y: ry }}><div className="absolute top-[42%] left-1/2 grid w-[200vmax] -translate-1/2 rotate-[24deg] gap-[clamp(6px,0.9vw,14px)]">{RIBBONS.map((_, i) => <Ribbon key={i} i={i} scroll={scroll} />)}</div></motion.div>
        {/* Plan avant */}
        {photo && <div className={`absolute ${FRAME} ${STAGE} ${photo.cutout ? "" : "mix-blend-lighten"}`}><Player photo={photo} x={px} y={py} /></div>}
        {/* Assombrit la zone de lecture, puis le bas de l'écran */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_44%_26%_at_50%_84%,#07090ce6,#07090c99_60%,transparent)] max-sm:bg-[linear-gradient(transparent_30%,#07090ccc_60%)]" />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-bg via-bg/75 to-transparent" />
      </div>
      <LaserRule />
      <motion.div className="mx-auto flex w-full max-w-[1440px] grow flex-col items-center justify-end gap-3.5 pt-[290px] sm:pt-[clamp(262px,38.5svh,460px)] pr-4 pb-4 pl-18 lg:pb-[clamp(6px,1.2svh,20px)] text-center sm:px-24 lg:gap-[clamp(5px,1svh,20px)] lg:px-32" variants={GROUP} initial="hidden" animate="show">
        <h1 id="titre" className="text-[clamp(46px,min(8vw,8.4svh),112px)] leading-[0.98]! font-bold tracking-[-0.01em] whitespace-nowrap drop-shadow-[0_6px_18px_#07090c]">
          {["Wemby //", "No-fly zone"].map((l, i) => <motion.span key={l} className="block" variants={ITEM}><span className="inline-block -skew-x-8 bg-linear-to-b from-white from-35% to-[#aeb9c6] bg-clip-text px-[0.08em] text-transparent">{l}</span>{!i && " "}</motion.span>)}
        </h1>
        <motion.div variants={ITEM}>
          <Odometer value={s.total} />
          {/* La marge gauche compense l'espacement qui suit la dernière lettre : le mot reste centré. */}
          <p className="mt-3 pl-[0.35em] text-[15px] font-medium tracking-[0.35em] uppercase [text-shadow:0_1px_8px_#07090c]">{tr("hero.blocks")}</p>
        </motion.div>
        <motion.div variants={ITEM}>
          <button aria-label={tr("hero.scroll")} onClick={onScroll} className="grid size-11 place-items-center rounded-full text-ink/60 transition-colors duration-200 hover:text-ink">
            <motion.span aria-hidden="true" animate={{ y: [0, 6, 0] }} transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}><ChevronDown size={24} strokeWidth={1.5} /></motion.span>
          </button>
        </motion.div>
      </motion.div>
    </section>
  );
}
