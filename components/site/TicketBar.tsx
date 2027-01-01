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
  const { lang, tr } = useI18n(), [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const row: ScheduleRow | null = api ? [api.date, api.opponent, api.home ? 1 : 0, api.venue] : null;
  const g = now ? upcoming(d.schedule, row, now)[0] : null;
  // Pas de flou sous 1024 px : il retiendrait dans la barre le menu fixé en bas de l'écran.
  const bar = (ticket: ReactNode, hanging?: ReactNode) => (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-bg/95 lg:backdrop-blur-sm">
      <div className="wrap flex h-16 items-center gap-2 sm:gap-3">
        <Link href={`/${lang}`} onClick={() => { if (location.pathname === `/${lang}`) scrollTo({ top: 0, behavior: "smooth" }); }} className="shrink-0 font-disp text-xl font-semibold whitespace-nowrap uppercase max-sm:py-2 max-sm:text-[15px] max-sm:leading-[1.15]">Wemby <span className="barres-obliques">{"//"}</span> <br className="sm:hidden" />No-fly zone</Link>
        <Nav />
        <i aria-hidden="true" className="mr-auto" />
        {ticket}
        <LangSwitch />
        {/* « À propos » reste accessible depuis le pied de page. */}
        <button className="btn w-11 shrink-0 px-0 max-xl:hidden" aria-label={tr("common.about")} title={tr("common.about")} onClick={onAbout}><Info size={18} aria-hidden="true" /></button>
      </div>
      {hanging}
    </header>
  );
  if (!g) return bar(<span className="note lg:min-w-40">{now ? tr("ticket.stale") : ""}</span>);

  const t = Date.parse(g[0]), s = Math.floor((t - now) / 1000), live = s <= 0 && now < t + GAME_MS, sep = g[2] ? "vs" : "@";
  const units: [number, string][] = [[Math.floor(s / 86400), tr("ticket.d")], [Math.floor(s / 3600) % 24, tr("ticket.h")], [Math.floor(s / 60) % 60, tr("ticket.m")], [s % 60, tr("ticket.s")]];
  // Les unités à zéro en tête disparaissent ; deux au plus, une sur les plus petits écrans.
  while (units.length > 2 && !units[0][0]) units.shift();
  units.length = 2;
  const title = `Spurs ${sep} ${d.teams[g[1]]}`, end = t + 2.5 * 36e5;
  const ics = () => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Contres Wembanyama//FR", "BEGIN:VEVENT", `UID:${stamp(t)}-spurs`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(t)}`, `DTEND:${stamp(end)}`, `SUMMARY:${title}`, `LOCATION:${g[3].replace(/,/g, "\\,")}`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  const match = { title, away: g[1], sep, live, units, calendar: (close: () => void) => (
    <>
      <a className="flex min-h-11 items-center rounded-lg px-3 hover:bg-line" target="_blank" rel="noopener noreferrer" href={`https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${stamp(t)}/${stamp(end)}`, location: g[3] })}`}>{tr("ticket.google")}</a>
      {save && <button className="flex min-h-11 items-center rounded-lg px-3 text-left hover:bg-line" onClick={() => { close(); save(`${tr("ticket.file")}.ics`, new Blob([ics()], { type: "text/calendar" })).catch(() => {}); }}>{tr("ticket.ics")}</button>}
    </>
  ) };
  // Ordinateur : le billet pend sous la barre et n'en bouge pas. Téléphone et tablette : il reste couché dans la barre.
  return bar(<Compact {...match} />, <Hanging {...match} />);
}

interface Match { title: string; away: string; sep: string; live: boolean; units: [number, string][]; calendar: (close: () => void) => ReactNode }
const two = (n: number) => String(n).padStart(2, "0");

/** Billet vertical, sorti de la barre comme d'une imprimante ; le toucher ouvre le menu du calendrier */
function Hanging({ title, away, sep, live, units, calendar }: Match) {
  const { tr } = useI18n(), [menu, setMenu, box] = useMenu<HTMLDivElement>();
  return (
    <div ref={box} className="absolute top-full right-[max(16px,calc(50%-604px))] w-[58px] max-lg:hidden min-[1376px]:right-[calc(50%-676px)]">
      <div className="[clip-path:inset(0_-40px_-40px_-40px)]">
        <motion.button className="block w-full text-center text-[#0b1016] drop-shadow-[0_3px_10px_#00B2A966]" aria-label={`${title}. ${tr("ticket.add")}`} aria-expanded={menu} onClick={() => setMenu(!menu)} initial={{ y: "-100%" }} animate={{ y: 0 }} transition={{ type: "spring", stiffness: 70, damping: 15, delay: 0.3 }}>
          <span aria-hidden="true" className="souche block pt-2 pb-1.5 font-disp text-[15px] leading-none font-semibold uppercase">
            SAS<span className="my-px flex items-center justify-center gap-1 text-[10px] text-[#5b6675] before:h-px before:w-2 before:bg-[#0b1016]/25 after:h-px after:w-2 after:bg-[#0b1016]/25">{sep}</span>{away}
          </span>
          <span className="talon relative block pt-1.5 pb-0.5">
            <i aria-hidden="true" className="absolute inset-x-1.5 top-0 border-t border-dashed border-[#0b1016]/35" />
            <span className="num block" role="timer" aria-label={tr("ticket.countdown")}>
              {live ? <span className="block text-[10px] leading-[15px] font-semibold text-[#b3123f] uppercase">{tr("ticket.live")}</span> : units.map(([n, u], i) => <span key={i} className="flex items-baseline justify-center gap-px text-[13px] leading-[15px] font-semibold">{two(n)}<small className="font-sans text-[9px] font-medium text-[#3b4555]">{u}</small></span>)}
            </span>
            <i aria-hidden="true" className="barcode mx-auto mt-1 block h-2 w-9" />
          </span>
          <i aria-hidden="true" className="dents block h-1" />
        </motion.button>
      </div>
      {menu && <div className="card absolute top-3 right-[calc(100%+10px)] z-10 grid w-60 p-1.5 text-sm shadow-xl">{calendar(() => setMenu(false))}</div>}
    </div>
  );
}

/** Billet couché, dans la barre (téléphone et tablette) */
function Compact({ title, away, sep, live, units, calendar }: Match) {
  const { tr } = useI18n(), [menu, setMenu, box] = useMenu<HTMLDivElement>();
  return (
    <div ref={box} className="relative flex shrink-0 items-center gap-3 lg:hidden">
      <button className="relative isolate flex h-9 items-center gap-2 px-3 text-[#0b1016] drop-shadow-[0_0_14px_#00B2A955] max-[354px]:gap-1.5 max-[354px]:px-2" aria-label={`${title}. ${tr("ticket.add")}`} aria-expanded={menu} onClick={() => setMenu(!menu)}>
        <span aria-hidden="true" className="ticket absolute inset-0 -z-10" />
        <span aria-hidden="true" className={`relative size-2 shrink-0 rounded-full max-sm:hidden ${live ? "bg-rose text-rose" : "bg-live text-live"}`}><i className="onde" /></span>
        <span className="font-disp text-[15px] leading-none font-semibold whitespace-nowrap uppercase">SAS <span className="text-[#5b6675]">{sep}</span> {away}</span>
        <span aria-hidden="true" className="h-6 shrink-0 border-l-2 border-dashed border-[#0b1016]/30" />
        <span className="num flex shrink-0 items-baseline gap-1 text-sm leading-none font-semibold" role="timer" aria-label={tr("ticket.countdown")}>
          {live ? <span className="text-[#b3123f] uppercase">{tr("ticket.live")}</span> : units.map(([n, u], i) => <span key={i} className={i ? "max-[354px]:hidden" : ""}>{two(n)}<small className="ml-px font-sans text-[10px] font-medium text-[#3b4555]">{u}</small></span>)}
        </span>
      </button>
      <button className="btn w-11 px-0 max-sm:hidden" aria-label={tr("ticket.add")} aria-expanded={menu} onClick={() => setMenu(!menu)}><CalendarPlus size={18} aria-hidden="true" /></button>
      {menu && <div className="card absolute top-12 right-0 z-10 grid w-60 p-1.5 text-sm shadow-xl">{calendar(() => setMenu(false))}</div>}
    </div>
  );
}
