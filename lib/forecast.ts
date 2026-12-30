// Prévision du Radar avec ses réglages de départ. Lu aussi par scripts/, hors de Next : imports avec extension.
import { calculateBlockProbability } from "./calculateBlockProbability.ts";
import { health } from "./health.ts";
import { projectMinutes } from "./projectMinutes.ts";
import type { ScheduleRow, WembyData } from "./types.ts";

/** Minutes de Wembanyama à l'ouverture du Radar */
export const START_MINUTES = 32;
/** Prévisions gardées avant chaque match, par date américaine. players : [nom, probabilité en %, contres attendus], du plus exposé au moins exposé */
export type Archive = Record<string, { opponent: string; home: number; at: string; minutes: number; players: [string, number, number][] }>;

/** Date du match aux États-Unis, la même que dans `games` */
export const usDate = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/New_York" });

export function forecast(d: Pick<WembyData, "leagueProfiles" | "teamGames" | "model">, g: ScheduleRow, minutes = START_MINUTES) {
  const l = d.leagueProfiles.filter((p) => p.team === g[1]), m = projectMinutes(l.map((p) => ({ ...p, absent: health(p.blessure, g[0]) === "out" })), d.teamGames[g[1]] ?? 1, d.model.minutes);
  return l.map((p) => ({ p, min: m.get(p.id) ?? 0 })).filter((x) => x.min).map(({ p, min }) => {
    const r = calculateBlockProbability(minutes, { ...p, projectedMinutes: min }, false, d.model);
    return { name: p.name, pct: Math.round(r.probability), expected: r.expectedBlocks };
  }).sort((a, b) => b.expected - a.expected);
}
