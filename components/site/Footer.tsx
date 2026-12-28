"use client";
import { Info } from "lucide-react";
import { longDay } from "@/lib/format";
import { site } from "@/lib/site";
import type { WembyData } from "@/lib/types";

const A = ({ u, children }: { u: string; children: string }) => <a className="underline decoration-dim underline-offset-2 transition-colors duration-200 hover:text-ink" href={u} target="_blank" rel="noopener noreferrer">{children}</a>;

export function Footer({ d, legal, onAbout }: { d: WembyData | null; legal: string; onAbout: () => void }) {
  const pbp = <>Détail des contres : play-by-play NBA archivé par <A u="https://github.com/shufinskiy/nba_data">nba_data</A>.</>;
  return (
    <footer className="mt-12">
      <div aria-hidden="true" className="flex h-[3px]"><i className="flex-1 bg-teal" /><i className="flex-1 bg-rose" /><i className="flex-1 bg-orange" /></div>
      <div className="wrap grid gap-8 py-10 text-[13px] leading-relaxed text-mut md:grid-cols-[1.1fr_1.6fr] md:gap-14">
        <div>
          <p className="font-disp text-xl font-medium text-ink uppercase">Wemby <span className="text-teal">{"//"}</span> No-fly zone</p>
          <p className="mt-1 text-sm font-medium text-teal">{site.domain}</p>
          <p className="mt-2 max-w-xs">Site de fan non officiel, sans lien avec Victor Wembanyama, les San Antonio Spurs ou la NBA.</p>
          <button className="btn mt-4 text-ink" onClick={onAbout}><Info size={17} aria-hidden="true" />À propos et méthodologie</button>
        </div>
        <div className="space-y-3">
          {d && (
            <>
              <p className="text-ink">Dernière mise à jour : <time dateTime={d.updatedAt} className="num">{new Date(d.updatedAt).toLocaleString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}</time> <span className="text-mut">(heure de Paris)</span></p>
              <p>Statistiques arrêtées au {longDay(d.meta.statsAu)}, saison régulière seule. L’atteinte de 3,96 m est une estimation.</p>
              <p>{d.meta.source === "balldontlie" ? <>Saison en cours, effectifs, blessures et calendrier : <A u="https://www.balldontlie.io/">BALLDONTLIE</A>. {pbp}</> : <>Totaux, moyennes et effectifs : <A u="https://www.basketball-reference.com/players/w/wembavi01.html">Basketball-Reference</A>. {pbp} Totaux par joueur : <A u="https://airalamo.com/posts/list-every-nba-player-victor-wembanyama-has-blocked">Air Alamo</A>. Matchs 2026-27 et blessures : <A u="https://www.espn.com/nba/player/gamelog/_/id/5104157/victor-wembanyama">ESPN</A>. Quart-temps 2026-27 : <A u="https://www.statmuse.com/nba/ask/victor-wembanyama-total-4th-quarter-blocks">StatMuse</A>.</>}</p>
            </>
          )}
          {legal && <p><a className="text-ink underline underline-offset-2" href={legal}>Mentions légales et confidentialité</a></p>}
        </div>
      </div>
    </footer>
  );
}
