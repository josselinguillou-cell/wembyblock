import { calculateBlockProbability } from "./calculateBlockProbability";
import { playoffBlocks, run } from "./playoffs";
import { projectMinutes } from "./projectMinutes";
import { health, ranking, summarize, upcoming } from "./stats";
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
    n: all.length, date: d.meta.victimesAu, top: all.slice(0, 40).map((x) => ({ name: x.v.nom, team: x.v.equipe, n: x.n })),
    // Contré en playoffs : il garde sa place dans les Intouchables (saison régulière), mais pas dans une liste « jamais contrés ».
    never: d.untouchables.map(faced).filter((u) => u.cats.includes("elite") && !playoffBlocks(u.nom)).sort((a, b) => b.min - a.min).map((u) => ({ name: u.nom, team: u.equipe ?? "", min: Math.round(u.min) })),
  };
};

export const replayFacts = (d: WembyData, n = 20) => ({ total: d.clips.length, last: d.clips.slice(-n).reverse().map((c) => ({ name: c.victimName, team: c.opponent, date: c.date, quarter: c.quarter, clock: c.clock })) });

/** Prochain match, avec les réglages de départ du Radar : 32 minutes, sans faute précoce ni forfait ajouté à la main */
export const radarFacts = (d: WembyData, minutes = 32, now = Date.now()) => {
  const g = upcoming(d.schedule, null, now)[0];
  if (!g) return null;
  const l = d.leagueProfiles.filter((p) => p.team === g[1]), m = projectMinutes(l.map((p) => ({ ...p, absent: health(p.blessure, g[0]) === "out" })), d.teamGames[g[1]] ?? 1, d.model.minutes);
  const top = l.map((p) => ({ name: p.name, min: m.get(p.id) ?? 0, p })).filter((x) => x.min).map((x) => ({ name: x.name, pct: Math.round(calculateBlockProbability(minutes, { ...x.p, projectedMinutes: x.min }, false, d.model).probability) })).sort((a, b) => b.pct - a.pct).slice(0, 8);
  // Date du match aux États-Unis, la même pour le serveur et pour le visiteur
  return { opponent: d.teams[g[1]], home: !!g[2], date: new Date(g[0]).toLocaleDateString("en-CA", { timeZone: "America/New_York" }), minutes, top };
};
