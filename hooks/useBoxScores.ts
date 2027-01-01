"use client";
import { useEffect, useState } from "react";

/** [adresse, adresse à 3 points, rebonds, passes, contres, points dans la raquette, balles perdues] ; adresses en % */
type TeamLine = number[];
/** Une feuille de match de box_scores.json. Dans chaque paire, les Spurs d'abord ; fg, tp et ft : [réussis, tentés]. */
export interface BoxScore {
  home: 0 | 1;
  score: [number, number];
  periods: [number[], number[]];
  wemby: { min: number; pts: number; reb: number; ast: number; blk: number; stl: number; fg: [number, number]; tp: [number, number]; ft: [number, number]; pm: number };
  spurs: TeamLine;
  opp: TeamLine;
  /** [joueur, points, rebonds, passes], les cinq meilleurs marqueurs des Spurs */
  best: [string, number, number, number][];
}
/** Clé : YYYY-MM-DD-OPP */
export type BoxScores = Record<string, BoxScore>;

/** Surnom d'une équipe NBA, ex. « Hornets » ; seul Portland en a un de deux mots */
export const nickname = (team: string) => (team.endsWith("Trail Blazers") ? "Trail Blazers" : team.split(" ").at(-1)!);

let pending: Promise<BoxScores> | undefined;
const load = () => (pending ??= fetch("/data/box_scores.json").then((r) => { if (!r.ok) throw new Error(`box_scores.json : HTTP ${r.status}`); return r.json(); }).catch((e) => { pending = undefined; throw e; }));

/** Chargé à l'ouverture de l'onglet Highlights seulement ; null en attendant, "failed" si le fichier est injoignable */
export function useBoxScores(): BoxScores | null | "failed" {
  const [boxes, set] = useState<BoxScores | null | "failed">(null);
  useEffect(() => {
    let on = true;
    load().then((b) => { if (on) set(b); }, () => { if (on) set("failed"); });
    return () => { on = false; };
  }, []);
  return boxes;
}
