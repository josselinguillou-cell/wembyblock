// data/block_jobs.json : job d'été de chaque contre. Outil de tri réservé à /admin-videos : hors de public/, jamais envoyé aux visiteurs.
/** Mêmes identifiants que les cartes des jobs d'été */
export const JOBS = /** @type {const} */ ([["videur", "Le Videur"], ["caissier", "Le Caissier"], ["magasinier", "Le Magasinier"], ["depanneur", "Le Dépanneur"], ["livreur", "Le Livreur"], ["astronaute", "L'Astronaute"], ["menuisier", "Le Menuisier"]]);
const IDS = new Set(JOBS.map(([id]) => id));

/** @typedef {Record<string, Record<string, string>>} BlockJobs Match, puis contre : son job */
/** @typedef {Record<string, Record<string, string | null>>} JobEdits null retire le job */

/** Identifiant d'un contre avant l'import des données de la NBA : un job saisi alors reste attaché au contre. */
const moment = (b) => (b.quarter ? `q${b.quarter}-${b.clock}` : b.id);

/** Job du contre, ou "" s'il n'est pas classé
 * @param {Record<string, string | null> | undefined} game
 * @param {{ id: string, quarter: number | null, clock: string | null }} b
 * @returns {string} */
export const jobOf = (game, b) => game?.[b.id] ?? game?.[moment(b)] ?? "";

/** Reporte les jobs choisis sans toucher aux autres. Un contre absent de `overrides` est ignoré.
 * @param {BlockJobs} jobs
 * @param {JobEdits} edits
 * @param {Record<string, any>} overrides
 * @returns {BlockJobs} */
export function applyJobs(jobs, edits, overrides) {
  const out = { ...jobs };
  for (const [key, edit] of Object.entries(edits)) {
    const blocks = Object.hasOwn(overrides, key) ? overrides[key].blocks : null;
    if (!Array.isArray(blocks)) continue;
    const game = { ...out[key] };
    for (const b of blocks) {
      if (!Object.hasOwn(edit, b.id)) continue;
      delete game[moment(b)];
      delete game[b.id];
      if (edit[b.id]) game[b.id] = edit[b.id];
    }
    if (Object.keys(game).length) out[key] = game;
    else delete out[key];
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? 1 : -1)));
}

/** @param {unknown} jobs @returns {string[]} */
export function checkJobs(jobs) {
  const plain = (x) => !!x && typeof x === "object" && !Array.isArray(x);
  if (!plain(jobs)) return ["block_jobs.json : un objet est attendu"];
  return Object.entries(jobs).flatMap(([key, game]) => !/^\d{4}-\d{2}-\d{2}-[A-Z]{3}$/.test(key) || !plain(game) ? [`block_jobs.json : ${key} n'est pas un match`] : Object.entries(game).filter(([, job]) => !IDS.has(job)).map(([id, job]) => `block_jobs.json : ${key}, ${id} : job « ${job} » inconnu`));
}

/** @param {BlockJobs} jobs */
export const stringifyJobs = (jobs) => `${JSON.stringify(jobs, null, 2)}\n`;
