#!/usr/bin/env node
// Complète public/data/box_scores.json, lu par l'onglet Highlights : score, statistiques de Wembanyama et des deux équipes, depuis les feuilles de match publiques d'ESPN.
//   npm run boxscores            les matchs de wemby_data.json qui n'y sont pas encore
//   npm run boxscores -- --tout  tous les matchs, à nouveau
import { readFile, writeFile } from "node:fs/promises";
import { boxOf, checkBoxes, espnDay, espnTeam, stringifyBoxes } from "./lib/boxScores.mjs";

const WEMBY = "5104157", API = "https://site.web.api.espn.com/apis", file = (n) => new URL(`../public/data/${n}`, import.meta.url);
const json = async (url) => {
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (attempt === 3) throw new Error(`ESPN ne répond pas (${e.message})`);
      await new Promise((ok) => setTimeout(ok, 1000 * attempt));
    }
  }
};
const data = JSON.parse(await readFile(file("wemby_data.json"), "utf8"));
const old = JSON.parse(await readFile(file("box_scores.json"), "utf8").catch((e) => { if (e.code === "ENOENT") return "{}"; throw e; }));
const boxes = { ...old }, todo = data.games.filter((g) => process.argv.includes("--tout") || !old[`${g[0]}-${g[1]}`]), problems = [], ids = new Map();
for (const year of new Set(todo.map((g) => g[3])))
  for (const [id, e] of Object.entries((await json(`${API}/common/v3/sports/basketball/nba/athletes/${WEMBY}/gamelog?season=${year + 1}`)).events ?? {})) ids.set(`${espnDay(e.gameDate)}-${espnTeam(e.opponent.abbreviation)}`, id);

const queue = [...todo];
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let g; (g = queue.shift()); ) {
    const key = `${g[0]}-${g[1]}`, id = ids.get(key);
    if (!id) { problems.push(`${key} : introuvable chez ESPN`); continue; }
    try {
      const box = boxOf(await json(`${API}/site/v2/sports/basketball/nba/summary?event=${id}`), WEMBY), wrong = checkBoxes({ [key]: box }, data);
      if (wrong.length) problems.push(...wrong); else boxes[key] = box;
    } catch (e) { problems.push(`${key} : ${e.message}`); }
  }
}));
await writeFile(file("box_scores.json"), stringifyBoxes(boxes));
console.log(`${todo.length - new Set(problems.map((p) => p.slice(0, 14))).size} feuilles de match ajoutées, ${Object.keys(boxes).length} sur ${data.games.length} matchs.`);
if (problems.length) { console.error(problems.join("\n")); process.exitCode = 1; }
