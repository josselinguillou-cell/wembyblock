"use client";
import { motion } from "framer-motion";
import { CalendarPlus, Info } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import { GAME_MS, type Health, upcoming } from "@/lib/stats";
import type { NextGame, ScheduleRow, Ticket } from "@/lib/types";
import { useI18n } from "./i18n";
import { LangSwitch } from "./LangSwitch";
import { Nav } from "./Nav";
import { useMenu } from "./ui";

export const DOT: Record<Health, string> = { ok: "bg-teal", q: "bg-orange", out: "bg-rose" };
const stamp = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d+/g, "");

export function TicketBar({ d, api, save, onAbout }: { d: Ticket; api: NextGame | null; save: ((name: string, blob: Blob) => Promise<void>) | null; onAbout: () => void }) {
  const { lang, tr } = useI18n(), [now, setNow] = useState(0), [menu, setMenu, box] = useMenu<HTMLDivElement>();
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const row: ScheduleRow | null = api ? [api.date, api.opponent, api.home ? 1 : 0, api.venue] : null;
  const g = now ? upcoming(d.schedule, row, now)[0] : null;
  // Pas de flou sous 1024 px : il retiendrait dans la barre le menu fixé en bas de l'écran.
  const bar = (ticket: ReactNode) => (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-bg/95 lg:backdrop-blur-sm">
      <div className="wrap flex h-16 items-center gap-2 sm:gap-3">
        <Link href={`/${lang}`} onClick={() => { if (location.pathname === `/${lang}`) scrollTo({ top: 0, behavior: "smooth" }); }} className="shrink-0 font-disp text-xl font-semibold whitespace-nowrap uppercase max-sm:py-2 max-sm:text-[15px] max-sm:leading-[1.15]">Wemby <span className="text-teal">{"//"}</span> <br className="sm:hidden" />No-fly zone</Link>
        <Nav />
        <i aria-hidden="true" className="mr-auto lg:hidden" />
        {ticket}
        <LangSwitch />
        {/* « À propos » reste accessible depuis le pied de page. */}
        <button className="btn w-11 shrink-0 px-0 max-xl:hidden" aria-label={tr("common.about")} title={tr("common.about")} onClick={onAbout}><Info size={18} aria-hidden="true" /></button>
      </div>
    </header>
  );
  if (!g) return bar(<span className="note lg:min-w-40">{now ? tr("ticket.stale") : ""}</span>);

  const t = Date.parse(g[0]), s = Math.floor((t - now) / 1000), live = s <= 0 && now < t + GAME_MS, sep = g[2] ? "vs" : "@";
  const units: [number, string][] = [[Math.floor(s / 86400), tr("ticket.d")], [Math.floor(s / 3600) % 24, tr("ticket.h")], [Math.floor(s / 60) % 60, tr("ticket.m")], [s % 60, tr("ticket.s")]];
  // Les unités à zéro en tête disparaissent ; trois au plus, deux sous 1280 px, une sur les plus petits écrans.
  while (units.length > 2 && !units[0][0]) units.shift();
  units.length = Math.min(units.length, 3);
  const title = `Spurs ${sep} ${d.teams[g[1]]}`, end = t + 2.5 * 36e5;
  const ics = () => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Contres Wembanyama//FR", "BEGIN:VEVENT", `UID:${stamp(t)}-spurs`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(t)}`, `DTEND:${stamp(end)}`, `SUMMARY:${title}`, `LOCATION:${g[3].replace(/,/g, "\\,")}`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  return bar(
    <div ref={box} className="relative flex shrink-0 items-center gap-2 sm:gap-3">
      <motion.div className="relative isolate flex h-11 min-w-0 shrink-0 items-center gap-2.5 px-3.5 text-[#0b1016] drop-shadow-[0_0_14px_#00B2A955] max-[399px]:gap-1.5 max-[399px]:px-2.5" initial={{ opacity: 0, y: -24, rotateX: 50 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ type: "spring", stiffness: 160, damping: 16 }}>
        <span aria-hidden="true" className="ticket absolute inset-0 -z-10" />
        <span aria-hidden="true" className={`relative size-2.5 shrink-0 rounded-full max-sm:hidden ${live ? "bg-rose text-rose" : "bg-live text-live"}`}><i className="onde" /></span>
        <p className="font-disp text-lg leading-none font-semibold whitespace-nowrap uppercase max-[399px]:text-[15px]"><span className="sr-only">{title}</span><span aria-hidden="true">SAS <span className="text-[#5b6675]">{sep}</span> {g[1]}</span></p>
        <span aria-hidden="true" className="h-8 shrink-0 border-l-2 border-dashed border-[#0b1016]/30" />
        <div className="num flex shrink-0 items-baseline gap-1.5 text-lg leading-none font-semibold max-[399px]:text-sm" role="timer" aria-label={tr("ticket.countdown")}>
          {live ? <span className="text-sm text-[#b3123f] uppercase">{tr("ticket.live")}</span> : units.map(([n, u], i) => <span key={i} className={i > 1 ? "max-xl:hidden" : i ? "max-[349px]:hidden" : ""}>{String(n).padStart(2, "0")}<small className="ml-0.5 font-sans text-[11px] font-medium text-[#3b4555]">{u}</small></span>)}
        </div>
        <span aria-hidden="true" className="barcode h-7 w-8 shrink-0 max-xl:hidden" />
        {/* Sur téléphone, toucher le billet ouvre le menu du calendrier. */}
        <button className="absolute inset-0 rounded-lg sm:hidden" aria-label={tr("ticket.add")} aria-expanded={menu} onClick={() => setMenu(!menu)} />
      </motion.div>
      <button className="btn w-11 px-0 max-sm:hidden" aria-label={tr("ticket.add")} aria-expanded={menu} onClick={() => setMenu(!menu)}><CalendarPlus size={18} aria-hidden="true" /></button>
      {menu && (
        <div className="card absolute top-13 right-0 z-10 grid w-60 p-1.5 text-sm shadow-xl">
          <a className="flex min-h-11 items-center rounded-lg px-3 hover:bg-line" target="_blank" rel="noopener noreferrer" href={`https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${stamp(t)}/${stamp(end)}`, location: g[3] })}`}>{tr("ticket.google")}</a>
          {save && <button className="flex min-h-11 items-center rounded-lg px-3 text-left hover:bg-line" onClick={() => { setMenu(false); save(`${tr("ticket.file")}.ics`, new Blob([ics()], { type: "text/calendar" })).catch(() => {}); }}>{tr("ticket.ics")}</button>}
        </div>
      )}
    </div>,
  );
}
