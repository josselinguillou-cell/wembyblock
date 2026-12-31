import { type Archive, forecast, START_MINUTES, usDate } from "./forecast";
import { key } from "./format";
import { playoffBlocks, run } from "./playoffs";
import { ranking, summarize, upcoming } from "./stats";
import type { WembyData } from "./types";
import { faced } from "./untouchables";

/**
 * L'essentiel de chaque page, calculé sur le serveur et écrit dans le HTML : un moteur de recherche le lit sans attendre le fichier complet.
 * Petits extraits seulement ; les vues interactives gardent leurs propres calculs, sur les mêmes données.
 */
export const statsFacts = (d: WembyData) => {
  const { total, games, record } = summarize(d);
  return { total, games, record, playoffs: run.blocks, date: d.meta.statsAu, seasons: d.seasons.map((s) => ({ season: s.season, games: s.matchs, blocks: s.contres, pts: s.pts, reb: s.reb })) };
};

export const playersFacts = (d: WembyData) => {
  const all = ranking(d, "all");
  return {
    n: all.length, date: d.meta.victimesAu, top: all.slice(0, 40).map((x) => ({ name: x.v.nom, team: x.v.equipe ?? "", n: x.n })),
    // Contré en playoffs : il garde sa place dans les Intouchables (saison régulière), mais pas dans une liste « jamais contrés ».
    never: d.untouchables.map(faced).filter((u) => u.cats.includes("elite") && !playoffBlocks(u.nom)).sort((a, b) => b.min - a.min).map((u) => ({ name: u.nom, team: u.equipe ?? "", min: Math.round(u.min) })),
  };
};

export const replayFacts = (d: WembyData, n = 20) => ({ total: d.clips.length, last: d.clips.slice(-n).reverse().map((c) => ({ name: c.victimName, team: c.opponent, date: c.date, quarter: c.quarter, clock: c.clock })) });

/** Prochain match, avec les réglages de départ du Radar */
export const radarFacts = (d: WembyData, now = Date.now()) => {
  const g = upcoming(d.schedule, null, now)[0];
  return g ? { opponent: d.teams[g[1]], home: !!g[2], date: usDate(g[0]), minutes: START_MINUTES, top: forecast(d, g).slice(0, 8).map((p) => ({ name: p.name, pct: p.pct })) } : null;
};

/** Dernier match joué dont la prévision a été gardée avant le coup d'envoi (scripts/archive-radar.mjs), face aux contres réels */
export const reviewFacts = (d: WembyData, kept: Archive) => {
  const at = d.games.findLastIndex((g) => kept[g[0]]?.opponent === g[1]);
  if (at < 0) return null;
  const [date, team, blocks] = d.games[at], { players, minutes } = kept[date], real = new Map<string, { name: string; n: number }>();
  for (const b of d.blocks) if (b[0] === at) { const name = d.victims[b[6]].nom, k = key(name); real.set(k, { name, n: (real.get(k)?.n ?? 0) + 1 }); }
  const known = new Set(players.map((p) => key(p[0]))), rows = players.map(([name, pct]) => ({ name, pct: pct as number | null, n: real.get(key(name))?.n ?? 0 }));
  for (const [k, r] of real) if (!known.has(k)) rows.push({ ...r, pct: null });
  return { date, team: d.teams[team], home: !!kept[date].home, blocks, minutes, expected: players.reduce((s, p) => s + p[2], 0), hit: rows.filter((r) => r.n).length, top: rows.slice(0, 5).filter((r) => r.n).length, rows: rows.filter((r, i) => i < 8 || r.n) };
};
