import { key, sum } from "./format";
import raw from "./playoffs.json";

/** Un match de playoffs de Wembanyama ; date américaine, score côté Spurs d'abord, ot = nombre de prolongations */
export interface PlayoffGame { date: string; opponent: string; home: number; round: number; game: number; us: number; them: number; ot: number; min: number; pts: number; reb: number; ast: number; blk: number; fgm: number; fga: number }
export interface PlayoffSeries { round: number; opponent: string; won: number; lost: number }
/** [index du match, période, chrono, joueur contré, valeur du tir] */
export type PlayoffBlock = [number, number, string, string, number];

/**
 * Sa seule campagne à ce jour (2025-26). Relevé le 30 décembre 2026 sur ESPN et Plain Text Sports, identiques sur les 22 matchs.
 * Fichier à part de wemby_data.json : les robots n'y touchent pas, et ces contres n'entrent pas dans le total en carrière.
 */
export const playoffs = raw as unknown as { season: number; series: PlayoffSeries[]; games: PlayoffGame[]; blocks: PlayoffBlock[] };

const { games, blocks } = playoffs, by = new Map<string, number>();
for (const b of blocks) by.set(b[3], (by.get(b[3]) ?? 0) + 1);

/** Nombre de contres subis en playoffs, 0 si aucun */
const count = new Map([...by].map(([name, n]) => [key(name), n]));
export const playoffBlocks = (name: string) => count.get(key(name)) ?? 0;

export const run = {
  games: games.length,
  blocks: sum(games.map((g) => g.blk)),
  best: Math.max(...games.map((g) => g.blk)),
  threes: blocks.filter((b) => b[4] === 3).length,
  fourth: blocks.filter((b) => b[1] === 4).length,
  victims: [...by].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, "fr")),
  avg: (k: "pts" | "reb" | "ast" | "blk") => sum(games.map((g) => g[k])) / games.length,
  fg: (sum(games.map((g) => g.fgm)) / sum(games.map((g) => g.fga))) * 100,
};
