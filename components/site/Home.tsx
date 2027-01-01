"use client";
import { ArrowRight, ChartColumn, CirclePlay, Crosshair, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { accentOf, OLD_TABS } from "@/lib/pages";
import { useShell } from "./context";
import { Hero } from "./Hero";
import { Highlights } from "./Highlights";
import { useI18n } from "./i18n";
import { JobsBanner } from "./JobsTab";

const DOORS = [["stats", ChartColumn], ["players", Users], ["replay", CirclePlay], ["radar", Crosshair]] as const;

export function Home() {
  const { s, config, ready, onMilestone } = useShell(), { lang } = useI18n(), router = useRouter();
  // Lien enregistré du temps des onglets (/fr#radar) : il mène à la page correspondante.
  useEffect(() => { const to = OLD_TABS[location.hash.slice(1)]; if (to) router.replace(`/${lang}/${to}`); }, [router, lang]);
  return (
    <>
      <Hero s={s} photo={config.hero} onScroll={() => document.getElementById("reperes")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })} />
      <Highlights s={s} portraits={config.portraits} ready={ready} onMilestone={onMilestone} />
      <JobsBanner />
      <Doors />
    </>
  );
}

/** Entrées vers les autres pages */
function Doors() {
  const { lang, tr } = useI18n();
  return (
    <section className="wrap pb-6" aria-labelledby="portes">
      <h2 id="portes" className="text-2xl font-semibold sm:text-3xl">{tr("doors.title")}</h2>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
        {DOORS.map(([id, Icon]) => (
          <li key={id} style={accentOf(id)}>
            <Link href={`/${lang}/${id}`} className="card coiffe group flex h-full items-start gap-4 p-5 transition-colors duration-200 hover:border-accent! lg:flex-col lg:p-6">
              <Icon size={26} aria-hidden="true" className="shrink-0 text-accent" />
              <span className="flex h-full flex-1 flex-col">
                <span className="flex items-center gap-2 font-disp text-2xl leading-none font-semibold uppercase">{tr(`nav.${id}`)}<ArrowRight size={18} aria-hidden="true" className="ml-auto text-mut transition-transform duration-200 group-hover:translate-x-1 group-hover:text-ink lg:ml-0" /></span>
                <span className="mt-2 text-[15px] leading-relaxed text-mut">{tr(`doors.${id}`)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
