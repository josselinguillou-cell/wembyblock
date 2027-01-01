"use client";
import { Info } from "lucide-react";
import Link from "next/link";
import type { Key } from "@/lib/i18n";
import { site } from "@/lib/site";
import type { WembyData } from "@/lib/types";
import { useI18n } from "./i18n";

const SOURCES = { data: "https://github.com/shufinskiy/nba_data", bdl: "https://www.balldontlie.io/", bref: "https://www.basketball-reference.com/players/w/wembavi01.html", air: "https://airalamo.com/posts/list-every-nba-player-victor-wembanyama-has-blocked", espn: "https://www.espn.com/nba/player/gamelog/_/id/5104157/victor-wembanyama", pbp: "https://plaintextsports.com/", cbs: "https://www.cbssports.com/nba/teams/SA/san-antonio-spurs/", muse: "https://www.statmuse.com/nba/ask/victor-wembanyama-total-4th-quarter-blocks" };
const LINKS = Object.fromEntries(Object.entries(SOURCES).map(([k, u]) => [k, (text: string) => <a className="underline decoration-dim underline-offset-2 transition-colors duration-200 hover:text-ink" href={u} target="_blank" rel="noopener noreferrer">{text}</a>]));

export function Footer({ d, legal, onAbout }: { d: WembyData | null; legal: string; onAbout: () => void }) {
  const { lang, tr, rich, local, longDay, dist } = useI18n(), src = (k: Key) => rich(k, {}, LINKS);
  return (
    <footer className="mt-12 bg-bg/95">
      <div aria-hidden="true" className="flex h-[3px]"><i className="flex-1 bg-teal" /><i className="flex-1 bg-rose" /><i className="flex-1 bg-orange" /></div>
      <div className="wrap grid gap-8 py-10 text-[13px] leading-relaxed text-mut md:grid-cols-[1.1fr_1.6fr] md:gap-14">
        <div>
          <p className="font-disp text-xl font-medium text-ink uppercase">Wemby <span className="text-teal">{"//"}</span> No-fly zone</p>
          <p className="mt-1 text-sm font-medium text-teal">{site.domain}</p>
          <p className="mt-2 max-w-xs">{tr("common.fan")}</p>
          <button className="btn mt-4 text-ink" onClick={onAbout}><Info size={17} aria-hidden="true" />{tr("common.about")}</button>
        </div>
        <div className="space-y-3">
          {d && (
            <>
              <p className="text-ink">{tr("footer.updated")} <time dateTime={d.updatedAt} className="num">{local(d.updatedAt, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}</time> <span className="text-mut">({tr("ticket.local")})</span></p>
              <p>{tr("footer.stats", { date: longDay(d.meta.statsAu), reach: dist(3.96, lang === "en" ? 0 : 2) })}</p>
              <p>{d.meta.source === "balldontlie" ? <>{src("footer.auto")} {src("footer.pbp")}</> : <>{src("footer.totals")} {src("footer.pbp")} {src("footer.more")}</>}</p>
            </>
          )}
          <p><Link className="text-ink underline underline-offset-2" href={`/${lang}/games`}>{tr("games.title")}</Link></p>
          {legal && <p><a className="text-ink underline underline-offset-2" href={legal}>{tr("footer.legal")}</a></p>}
        </div>
      </div>
    </footer>
  );
}
