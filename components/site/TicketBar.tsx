"use client";
import { CalendarPlus, Info } from "lucide-react";
import { useEffect, useState } from "react";
import { GAME_MS, type Health, health, upcoming } from "@/lib/stats";
import type { NextGame, ScheduleRow, WembyData } from "@/lib/types";

export const HEALTH: Record<Health, [string, string]> = { ok: ["bg-teal", "Disponible"], q: ["bg-orange", "Incertain"], out: ["bg-rose", "Forfait"] };
const stamp = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d+/g, "");
const nick = (n: string) => (n.startsWith("Portland") ? "Trail Blazers" : n.split(" ").at(-1));

export function TicketBar({ d, api, save, onAbout }: { d: WembyData | null; api: NextGame | null; save: ((name: string, blob: Blob) => Promise<void>) | null; onAbout: () => void }) {
  const [now, setNow] = useState(0), [menu, setMenu] = useState(false);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => { if (!(e.target as Element).closest?.("#agenda") || (e as KeyboardEvent).key === "Escape") setMenu(false); };
    addEventListener("click", close); addEventListener("keydown", close);
    return () => { removeEventListener("click", close); removeEventListener("keydown", close); };
  }, [menu]);

  const row: ScheduleRow | null = api ? [api.date, api.opponent, api.home ? 1 : 0, api.venue] : null;
  const g = d && now ? upcoming(d.schedule, row, now)[0] : null;
  const info = <button className="btn w-11 shrink-0 px-0" aria-label="À propos et méthodologie" title="À propos et méthodologie" onClick={onAbout}><Info size={18} aria-hidden="true" /></button>;
  const shell = "sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur-sm";
  if (!g || !d) return <header className={shell}><div className="wrap flex h-15 items-center justify-between gap-4"><span className="font-disp text-lg font-medium uppercase">Prochain match des Spurs</span><span className="note ml-auto">{d && now ? "Calendrier à mettre à jour" : ""}</span>{info}</div></header>;

  const t = Date.parse(g[0]), s = Math.floor((t - now) / 1000), live = s <= 0 && now < t + GAME_MS, sep = g[2] ? "vs" : "@";
  const state = health([d.wembanyama.statut, d.wembanyama.retour], g[0]), [dot, label] = HEALTH[state];
  const units: [number, string][] = [[Math.floor(s / 86400), "j"], [Math.floor(s / 3600) % 24, "h"], [Math.floor(s / 60) % 60, "min"], [s % 60, "s"]];
  if (!units[0][0]) units.shift();
  const when = `${new Date(t).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", weekday: "short", day: "numeric", month: "short" })} à ${new Date(t).toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }).replace(":", " h ")}`;
  const title = `Spurs ${sep} ${d.teams[g[1]]}`, end = t + 2.5 * 36e5;
  const ics = () => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Contres Wembanyama//FR", "BEGIN:VEVENT", `UID:${stamp(t)}-spurs`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(t)}`, `DTEND:${stamp(end)}`, `SUMMARY:${title}`, `LOCATION:${g[3].replace(/,/g, "\\,")}`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  return (
    <header className={shell} aria-label="Prochain match des Spurs">
      <div className="wrap flex h-15 items-center gap-3 sm:gap-6">
        <div className="min-w-0">
          <p className="truncate font-disp text-base leading-tight font-medium uppercase sm:text-lg">Spurs <span className="text-mut">{sep}</span> <span className="sm:hidden">{nick(d.teams[g[1]])}</span><span className="max-sm:hidden">{d.teams[g[1]]}</span></p>
          <p className="truncate text-xs text-mut sm:text-[13px]">{when}<span className="max-md:hidden"> (Paris) · {g[3]}</span></p>
        </div>
        <p className="flex items-center gap-2 text-[13px] text-mut max-lg:hidden"><i className={`size-2 rounded-full ${dot}`} />Wembanyama : <span className="text-ink">{label.toLowerCase()}{state !== "ok" && `, ${d.wembanyama.motif}`}</span></p>
        <div className="num ml-auto flex shrink-0 items-baseline gap-2 text-base font-medium sm:text-xl" role="timer" aria-label="Compte à rebours">
          {live ? <span className="flex items-center gap-2 text-sm text-teal sm:text-base"><i className="alerte size-2 rounded-full bg-teal" />En cours</span> : units.map(([n, u]) => <span key={u}>{String(n).padStart(2, "0")}<small className="ml-0.5 font-sans text-xs font-normal text-mut">{u}</small></span>)}
        </div>
        <span className="flex shrink-0 items-center gap-1.5 text-xs lg:hidden" title={`Wembanyama : ${label.toLowerCase()}`}><i className={`size-2 rounded-full ${dot}`} /><span className="max-sm:sr-only">{label}</span></span>
        <div id="agenda" className="relative shrink-0">
          <button className="btn w-11 px-0" aria-label="Ajouter le match au calendrier" aria-expanded={menu} onClick={() => setMenu(!menu)}><CalendarPlus size={18} aria-hidden="true" /></button>
          {menu && (
            <div className="card absolute top-13 right-0 grid w-60 p-1.5 text-sm shadow-xl">
              <a className="flex min-h-11 items-center rounded-lg px-3 hover:bg-line" target="_blank" rel="noopener noreferrer" href={`https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${stamp(t)}/${stamp(end)}`, location: g[3] })}`}>Google Agenda</a>
              {save && <button className="flex min-h-11 items-center rounded-lg px-3 text-left hover:bg-line" onClick={() => { setMenu(false); save("spurs-prochain-match.ics", new Blob([ics()], { type: "text/calendar" })).catch(() => {}); }}>Fichier .ics (Apple, Outlook)</button>}
            </div>
          )}
        </div>
        {info}
      </div>
    </header>
  );
}
