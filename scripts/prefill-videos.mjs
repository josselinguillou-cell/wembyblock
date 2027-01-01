#!/usr/bin/env node
// Pré-remplit public/data/video_overrides.json : vidéos des derniers matchs des Spurs, dans les seules cases vides.
//   node --env-file-if-exists=.env.local scripts/prefill-videos.mjs [--jours 4] [--essai]
// --essai cherche aussi les cases déjà remplies, pour comparer, et n'enregistre rien.
// Appelé par update_wemby_data.py, chaque matin par .github/workflows/prefill-videos.yml.
import { readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { findVideos } from "./lib/autoFind.mjs";
import { AUTO } from "./lib/videoSearch.mjs";
import { checkOverrides, fillGame, recentGames, REGIONS, stringifyOverrides, syncOverrides } from "./lib/videoOverrides.mjs";

const { values } = parseArgs({ options: { jours: { type: "string", default: "4" }, essai: { type: "boolean", default: false } } });
const file = (name) => new URL(`../public/data/${name}`, import.meta.url), read = async (name) => JSON.parse(await readFile(file(name), "utf8"));
const data = await read("wemby_data.json"), key = process.env.YOUTUBE_API_KEY?.trim();
let next = syncOverrides(data, await read("video_overrides.json"));

const games = recentGames(data, next, new Date(), Number(values.jours) || 4);
if (!games.length) console.log("Aucun match des Spurs ces derniers jours.");
for (const { id, date, opponent } of games) {
  const game = next[id] ?? { sources: Object.fromEntries(REGIONS.map((r) => [r, null])), blocks: [] }, regions = AUTO.filter((r) => values.essai || !game.sources[r]);
  if (!regions.length) { console.log(`${id} : déjà complet`); continue; }
  const found = await findVideos({ team: data.teams[opponent], date, blocks: game.blocks, regions, key });
  next = { ...next, [id]: fillGame(game, found) };
  for (const r of regions) console.log(`${id} ${r} : ${found[r].id ? `${found[r].id}  ${found[r].title}` : `${found[r].reason} ${found[r].detail ?? ""}`}${values.essai && game.sources[r] ? `  [enregistrée : ${game.sources[r]}]` : ""}`);
}
next = syncOverrides(data, next);
const problems = checkOverrides(next, data);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
if (values.essai) console.log("Essai : fichier non modifié");
else await writeFile(file("video_overrides.json"), stringifyOverrides(next));
