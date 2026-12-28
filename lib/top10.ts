import type { Lang } from "./i18n";
import type { WembyData } from "./types";

type Text = Record<Lang, string>;
/** Position en dixièmes de pied, panier en (0, 0), comme dans lib/court.ts */
export type Point = [number, number];
/** Une entrée de public/data/top10_blocks.json. Le classement et les mesures sont éditoriaux ; victim, date, quarter et clock désignent un contre réel. */
export interface TopBlock {
  rank: number;
  title: Text;
  victim: string;
  /** Identifiant NBA */
  victimId: number;
  opponent: string;
  date: string;
  quarter: number;
  clock: string;
  category: Text;
  whyChosen: Text;
  biomechanics: {
    /** Valeurs estimées par la rédaction, et non mesurées : le site le précise */
    estimated: true;
    /** m */ maxReach: number;
    /** s */ reactionTime: number;
    /** km/h */ closingSpeed: number;
    /** cm */ verticalLeap: number;
    /** shooter : position publiée du tir ; wembyStart : point de départ supposé */
    tacticalCoordinates: { shooter: Point; wembyStart: Point };
  };
  /** Clé du match dans video_overrides.json ; quarter et clock y désignent le contre */
  videoOverrideKey: string;
}

/** Position du contre dans blocks et clips ; -1 s'il est introuvable */
export const clipIndex = (d: Pick<WembyData, "clips">, b: TopBlock) =>
  d.clips.findIndex((c) => `${c.date}-${c.opponent}` === b.videoOverrideKey && c.quarter === b.quarter && c.clock === b.clock && c.victimName === b.victim);

/** Moments de l'animation, en secondes à vitesse normale */
export const TIMES = { release: 0.5, run: 0.9, span: 2, impact: 2.8, gauges: 3, end: 4.4 } as const;

/** Point de contact : sur la trajectoire du tir, un peu devant le tireur */
export function impactPoint([x, y]: Point): Point {
  const d = Math.hypot(x, y) || 1, step = Math.min(20, d * 0.45);
  return [x - (x / d) * step, y - (y / d) * step];
}
