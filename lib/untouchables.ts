import type { Untouchable } from "./types";

export const CATEGORIES = ["survivors", "elite", "noShot", "notMet"] as const;
export type Category = (typeof CATEGORIES)[number];
export interface Faced extends Untouchable { games: number; min: number; shots: number; approx: boolean; cats: Category[] }

/** Totaux face à Wembanyama, saison en cours comprise, et catégories. L'élite fait aussi partie des survivants ; sous 1 minute, aucune catégorie. */
export function faced(u: Untouchable): Faced {
  const s = u.saison, min = Math.round((u.minutes + (s?.minutes ?? 0)) * 10) / 10, shots = u.tirs + (s?.tirs ?? 0), cats: Category[] = [];
  if (min >= 1) cats.push(shots ? "survivors" : "noShot");
  if (min > 60) cats.push("elite");
  // Statut A sans détail de la saison : croisé, mais minutes inconnues.
  if (!min && u.equipe && (u.statut !== "A" || s)) cats.push("notMet");
  return { ...u, games: u.matchs + (s?.matchs ?? 0), min, shots, approx: !!s?.estime, cats };
}
