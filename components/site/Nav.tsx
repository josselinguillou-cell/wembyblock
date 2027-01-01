"use client";
import { motion } from "framer-motion";
import { Briefcase, ChartColumn, CirclePlay, Crosshair, Gamepad2, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { accentOf, pageOf } from "@/lib/pages";
import { useI18n } from "./i18n";

const ITEMS = [["stats", ChartColumn], ["players", Users], ["replay", CirclePlay], ["radar", Crosshair], ["jobs", Briefcase], ["games", Gamepad2]] as const;

/** Menu du site (l'accueil s'ouvre par le nom du site) : dans la barre du haut sur ordinateur, centré comme le titre de l'accueil ; en bas de l'écran, sous le pouce, sur téléphone et tablette, où les noms ne sont lus que par les lecteurs d'écran */
export function Nav() {
  const { lang, tr } = useI18n(), page = pageOf(usePathname());
  return (
    <nav aria-label={tr("nav.label")} className="border-white/10 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:border-t max-lg:bg-bg/95 max-lg:pb-[env(safe-area-inset-bottom)] max-lg:backdrop-blur-sm lg:absolute lg:inset-y-0 lg:left-1/2 lg:-translate-x-1/2">
      <ul className="grid grid-cols-6 max-lg:mx-auto max-lg:max-w-xl max-lg:px-1 lg:flex">
        {ITEMS.map(([id, Icon]) => {
          const on = id === page;
          return (
            <li key={id} style={accentOf(id)}>
              <Link href={`/${lang}/${id}`} aria-current={on ? "page" : undefined} onClick={() => { if (on) scrollTo({ top: 0, behavior: "smooth" }); }} className={`group relative flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors duration-200 lg:min-h-16 lg:px-3 lg:text-base xl:px-4 xl:text-[17px] ${on ? "text-ink" : "text-mut hover:text-ink"}`}>
                <Icon size={26} strokeWidth={1.8} aria-hidden="true" className={`relative z-1 lg:hidden text-accent ${on ? "" : "opacity-65"}`} /><span className="relative z-1 max-lg:sr-only">{tr(`nav.${id}`)}</span>
                {/* Ordinateur : chaque page montre déjà sa couleur, en trait fin */}
                {!on && <span aria-hidden="true" className="absolute inset-x-3 -bottom-px h-0.5 origin-center scale-x-40 bg-accent opacity-60 transition duration-200 group-hover:scale-x-100 group-hover:opacity-100 max-lg:hidden" />}
                {on && <motion.span layoutId="activePage" className="absolute inset-x-1 inset-y-0 lg:-bottom-px border-accent from-accent/30 to-transparent max-lg:border-t-[3px] max-lg:bg-linear-to-b lg:border-b-[3px] lg:bg-linear-to-t" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
