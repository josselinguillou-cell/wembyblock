"use client";
import { motion } from "framer-motion";
import { CalendarPlus, Info } from "lucide-react";
import { type MouseEvent, useEffect, useState } from "react";
import { GAME_MS, type Health, health, upcoming } from "@/lib/stats";
import type { NextGame, ScheduleRow, Ticket } from "@/lib/types";
import { useI18n } from "./i18n";
import { LangSwitch } from "./LangSwitch";
import { useMenu } from "./ui";

export const DOT: Record<Health, string> = { ok: "bg-teal", q: "bg-orange", out: "bg-rose" };
const stamp = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d+/g, "");
const nick = (n: string) => (n.startsWith("Portland") ? "Trail Blazers" : n.split(" ").at(-1));

/** Retour en haut, d'où que l'on soit ; l'onglet inscrit dans l'adresse est retiré pour qu'un rechargement reste en haut. */
const toTop = (e: MouseEvent) => {
  e.preventDefault();
  history.replaceState(null, "", location.pathname + location.search);
  scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
};

export function TicketBar({ d, api, save, onAbout }: { d: Ticket; api: NextGame | null; save: ((name: string, blob: Blob) => Promise<void>) | null; onAbout: () => void }) {
  const { tr, kickoff, injury } = useI18n(), [now, setNow] = useState(0), [menu, setMenu, box] = useMenu<HTMLDivElement>();
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const row: ScheduleRow | null = api ? [api.date, api.opponent, api.home ? 1 : 0, api.venue] : null;
  const g = now ? upcoming(d.schedule, row, now)[0] : null;
  // Sur téléphone, « À propos » reste accessible depuis le pied de page.
  const tools = <><LangSwitch /><button className="btn w-11 shrink-0 px-0 max-md:hidden" aria-label={tr("common.about")} title={tr("common.about")} onClick={onAbout}><Info size={18} aria-hidden="true" /></button></>;
  const shell = "sticky top-0 z-30 border-b border-white/10 bg-bg/90 backdrop-blur-sm";
  if (!g) return <header className={shell}><div className="wrap flex h-16 items-center justify-between gap-4"><span className="font-disp text-lg font-medium uppercase">{tr("ticket.next")}</span><span className="note ml-auto">{now ? tr("ticket.stale") : ""}</span>{tools}</div></header>;

  const t = Date.parse(g[0]), s = Math.floor((t - now) / 1000), live = s <= 0 && now < t + GAME_MS, sep = g[2] ? "vs" : "@";
  const state = health([d.wembanyama.statut, d.wembanyama.retour], g[0]), dot = DOT[state], label = tr(`health.${state}`);
  const units: [number, string][] = [[Math.floor(s / 86400), tr("ticket.d")], [Math.floor(s / 3600) % 24, tr("ticket.h")], [Math.floor(s / 60) % 60, tr("ticket.m")], [s % 60, tr("ticket.s")]];
  if (!units[0][0]) units.shift();
  const title = `Spurs ${sep} ${d.teams[g[1]]}`, end = t + 2.5 * 36e5;
  const ics = () => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Contres Wembanyama//FR", "BEGIN:VEVENT", `UID:${stamp(t)}-spurs`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(t)}`, `DTEND:${stamp(end)}`, `SUMMARY:${title}`, `LOCATION:${g[3].replace(/,/g, "\\,")}`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  return (
    <header className={shell} aria-label={tr("ticket.next")}>
      <div className="wrap flex h-16 items-center gap-2 sm:gap-3">
        <a href="#" onClick={toTop} className="mr-auto shrink-0 font-disp text-xl font-semibold whitespace-nowrap uppercase max-xl:hidden">Wemby <span className="text-teal">{"//"}</span> No-fly zone</a>
        <motion.div className="relative isolate flex h-12 min-w-0 items-center gap-2.5 px-3.5 text-[#0b1016] drop-shadow-[0_0_14px_#00B2A955] max-xl:flex-1 sm:gap-4 sm:px-5" initial={{ opacity: 0, y: -24, rotateX: 50 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ type: "spring", stiffness: 160, damping: 16 }}>
          <span aria-hidden="true" className="ticket absolute inset-0 -z-10" />
          <span aria-hidden="true" className={`relative size-2.5 shrink-0 rounded-full ${live ? "bg-rose text-rose" : "bg-live text-live"}`}><i className="onde" /></span>
          <div className="min-w-0">
            <p className="truncate font-disp text-base leading-tight font-semibold uppercase sm:text-lg"><span className="max-[419px]:hidden">Spurs</span><span className="min-[420px]:hidden">SAS</span> <span className="text-[#5b6675]">{sep}</span> <span className="min-[420px]:hidden">{g[1]}</span><span className="max-[419px]:hidden sm:hidden">{nick(d.teams[g[1]])}</span><span className="max-sm:hidden">{d.teams[g[1]]}</span></p>
            <p className="truncate text-xs text-[#3b4555]">{kickoff(t)}<span className="max-lg:hidden"> ({tr("ticket.local")}) · {g[3]}</span></p>
          </div>
          <span aria-hidden="true" className="h-9 shrink-0 border-l-2 border-dashed border-[#0b1016]/30 max-sm:ml-auto max-xl:ml-auto" />
          <div className="shrink-0">
            <div className="num flex items-baseline gap-1.5 text-base leading-tight font-semibold sm:gap-2 sm:text-lg" role="timer" aria-label={tr("ticket.countdown")}>
              {live ? <span className="text-sm text-[#b3123f] uppercase sm:text-base">{tr("ticket.live")}</span> : units.map(([n, u], i) => <span key={i} className={i === 3 ? "max-sm:hidden" : i === 2 && units.length === 4 ? "max-[419px]:hidden" : ""}>{String(n).padStart(2, "0")}<small className="ml-0.5 font-sans text-[11px] font-medium text-[#3b4555]">{u}</small></span>)}
            </div>
            <p className="flex items-center gap-1.5 text-xs text-[#3b4555]"><i className={`size-2 shrink-0 rounded-full ${dot}`} /><span className="max-md:sr-only">{tr("ticket.wemby")}</span> <span className="whitespace-nowrap max-[419px]:sr-only">{state === "ok" ? label.toLowerCase() : <>{label.toLowerCase()}<span className="max-lg:hidden">{tr("common.reason", { s: "", why: injury(d.wembanyama.motif) })}</span></>}</span></p>
          </div>
          <span aria-hidden="true" className="barcode h-8 w-11 shrink-0 max-lg:hidden" />
        </motion.div>
        <div ref={box} className="relative shrink-0">
          <button className="btn w-11 px-0" aria-label={tr("ticket.add")} aria-expanded={menu} onClick={() => setMenu(!menu)}><CalendarPlus size={18} aria-hidden="true" /></button>
          {menu && (
            <div className="card absolute top-13 right-0 grid w-60 p-1.5 text-sm shadow-xl">
              <a className="flex min-h-11 items-center rounded-lg px-3 hover:bg-line" target="_blank" rel="noopener noreferrer" href={`https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${stamp(t)}/${stamp(end)}`, location: g[3] })}`}>{tr("ticket.google")}</a>
              {save && <button className="flex min-h-11 items-center rounded-lg px-3 text-left hover:bg-line" onClick={() => { setMenu(false); save(`${tr("ticket.file")}.ics`, new Blob([ics()], { type: "text/calendar" })).catch(() => {}); }}>{tr("ticket.ics")}</button>}
            </div>
          )}
        </div>
        {tools}
      </div>
    </header>
  );
}
