import type { BlockModel, Player } from "./types";

/**
 * Sans coefficient, sur 181 matchs (2023-24 à 2025-26) : 3,44 contres prédits par match, 3,46 constatés.
 * model.calibration (0,95) abaisse donc le total projeté d'environ 5 % ; mettre 1 pour l'annuler.
 */
export function calculateBlockProbability(
  wembyMin: number,
  player: Player,
  foulTrouble: boolean,
  model: BlockModel,
) {
  // 1. Temps commun : part du match où Wembanyama joue × minutes du joueur
  const overlapMinutes = player.projectedMinutes * (wembyMin / 48);
  // 2. Fatigue (hypothèse, non testée)
  const fatigueFactor =
    wembyMin <= model.fatigueSeuil ? 1 : 1 - (wembyMin - model.fatigueSeuil) * model.fatigueParMinute;
  // 3. Exposition par minute : tirs proches et lointains, corrigés de l'historique du duel
  const lambdaPerMin =
    ((player.paintFGA_per36 * player.blockVulnerabilityRate +
      player.otherFGA_per36 * model.tauxLoin * player.h2hFactor) /
      36) *
    fatigueFactor *
    (foulTrouble ? model.fautes : 1) *
    model.calibration;
  // 4. Poisson
  const expectedBlocks = lambdaPerMin * overlapMinutes;
  const probability = wembyMin === 0 ? 0 : Math.min(model.plafond, (1 - Math.exp(-expectedBlocks)) * 100);

  return { overlapMinutes, fatigueFactor, lambdaPerMin, expectedBlocks, probability };
}
