"use client";
import { motion } from "framer-motion";
import { Briefcase, ChartColumn, Crosshair, House, Map, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { pageOf } from "@/lib/pages";
import { useI18n } from "./i18n";

const ITEMS = [["", "home", House], ["stats", "stats", ChartColumn], ["players", "players", Users], ["court", "court", Map], ["radar", "radar", Crosshair], ["jobs", "jobs", Briefcase]] as const;

/** Menu du site : en haut sur ordinateur, en bas de l'écran, sous le pouce, sur téléphone et tablette */
export function Nav() {
  const { lang, tr } = useI18n(), page = pageOf(usePathname());
  return (
    <nav aria-label={tr("nav.label")} className="z-30 border-white/10 bg-bg/95 backdrop-blur-sm max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:border-t max-lg:pb-[env(safe-area-inset-bottom)] lg:sticky lg:top-16 lg:border-b">
      <ul className="wrap grid grid-cols-6 max-lg:max-w-xl max-lg:px-1 lg:flex lg:gap-2">
        {ITEMS.map(([path, id, Icon]) => {
          const on = path === page;
          return (
            <li key={id}>
              <Link href={`/${lang}${path && `/${path}`}`} aria-current={on ? "page" : undefined} onClick={() => { if (on) scrollTo({ top: 0, behavior: "smooth" }); }} className={`relative flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-200 lg:min-h-12 lg:flex-row lg:gap-2 lg:px-4 lg:text-[15px] ${on ? "text-ink" : "text-mut hover:text-ink"}`}>
                <Icon size={20} aria-hidden="true" className={`relative z-1 lg:size-[18px] ${on ? "text-teal" : ""}`} /><span className="relative z-1">{tr(`nav.${id}`)}</span>
                {on && <motion.span layoutId="activePage" className="absolute inset-x-1 inset-y-0 border-teal from-teal/22 to-transparent max-lg:border-t-[3px] max-lg:bg-linear-to-b lg:border-b-[3px] lg:bg-linear-to-t" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
