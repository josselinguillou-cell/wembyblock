"use client";
import { createContext, useContext } from "react";
import type { Entry, SeasonFilter } from "@/lib/stats";
import type { Milestone, NextGame, SiteConfig, Summary, WembyData } from "@/lib/types";

export interface Drawer { list: Entry[]; at: number; victim?: number }
export interface Dash {
  d: WembyData;
  api: NextGame | null;
  config: SiteConfig;
  season: SeasonFilter;
  setSeason: (s: SeasonFilter) => void;
  open: (list: Entry[], at?: number, victim?: number) => void;
  /** Enregistre une image ; null quand la page ne peut pas proposer de téléchargement */
  save: ((name: string, blob: Blob) => Promise<void>) | null;
}
export const DashContext = createContext<Dash | null>(null);
export const useDash = () => {
  const c = useContext(DashContext);
  if (!c) throw new Error("DashContext absent");
  return c;
};

/** Ce qui est prêt dès le premier affichage, avant le fichier complet */
export interface Shell { s: Summary; config: SiteConfig; ready: boolean; /** Fichier complet injoignable */ failed: boolean; onMilestone: (m: Milestone) => void }
export const ShellContext = createContext<Shell | null>(null);
export const useShell = () => {
  const c = useContext(ShellContext);
  if (!c) throw new Error("ShellContext absent");
  return c;
};
