"use client";
import { createContext, useContext } from "react";
import type { Entry, SeasonFilter } from "@/lib/stats";
import type { JobId } from "@/lib/jobs";
import type { NextGame, SiteConfig, WembyData } from "@/lib/types";

export interface Drawer { list: Entry[]; at: number; victim?: number }
export interface Dash {
  d: WembyData;
  api: NextGame | null;
  config: SiteConfig;
  season: SeasonFilter;
  setSeason: (s: SeasonFilter) => void;
  /** Job d’été affiché */
  job: JobId;
  setJob: (id: JobId) => void;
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
