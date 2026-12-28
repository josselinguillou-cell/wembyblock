import type { MinutesModel, RosterEntry } from "./types";

const group = (pos: string) => (/G/.test(pos) ? "G" : pos === "C" ? "C" : "F");
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

/**
 * Répartit les 240 minutes de l'équipe entre les joueurs disponibles.
 * Rotation : moyenne de la saison. Bout de banc : moyenne × part des matchs joués.
 * Les minutes des absents vont en priorité aux joueurs du même poste, sous un plafond individuel.
 */
export function projectMinutes(roster: RosterEntry[], teamGames: number, cfg: MinutesModel): Map<string, number> {
  const available = roster.filter((x) => !x.absent);
  const out = { G: 0, F: 0, C: 0 };
  for (const x of roster) if (x.absent) out[group(x.pos)] += x.projectedMinutes;
  const missing = out.G + out.F + out.C;

  const base = available.map(
    (x) => x.projectedMinutes * (x.projectedMinutes >= cfg.rotation ? 1 : Math.min(1, x.gamesPlayed / teamGames)),
  );
  const cap = available.map((x) =>
    Math.max(x.projectedMinutes, Math.min(cfg.plafond, x.projectedMinutes * cfg.croissance + cfg.marge)),
  );
  const weight = available.map(
    (x, i) => base[i] * (1 + (missing ? (cfg.memePoste * out[group(x.pos)]) / missing : 0)),
  );

  let m = base.slice();
  const s0 = sum(m);
  if (s0 > cfg.total) {
    m = m.map((v) => (v * cfg.total) / s0);
  } else {
    for (let k = 0; k < 12; k++) {
      const left = cfg.total - sum(m);
      if (left < 0.05) break;
      const free = m.map((v, i) => v < cap[i] - 1e-6 && weight[i] > 0);
      const w = sum(weight.filter((_, i) => free[i]));
      if (!w) break;
      m = m.map((v, i) => (free[i] ? Math.min(cap[i], v + (left * weight[i]) / w) : v));
    }
  }
  return new Map(available.map((x, i) => [x.id, m[i]]));
}
