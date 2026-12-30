#!/usr/bin/env node
// Met à jour public/data/wemby_data.json depuis BALLDONTLIE.
//   BDL_API_KEY=... npm run data:update
// Offre ALL-STAR : statistiques, effectifs, blessures, calendrier.
// Offre GOAT : en plus, victime et position de chaque contre de la saison.
import { readFile, rename, writeFile } from "node:fs/promises";
import { createClient, TierError } from "./lib/bdl.mjs";
import { archiveForecasts } from "./archive-radar.mjs";
import { build, buildSchedule, check, countedGames, minutes, stringify } from "./lib/build.mjs";
import { key } from "./lib/names.mjs";

const FILE = new URL("../public/data/wemby_data.json", import.meta.url);
const apiKey = process.env.BDL_API_KEY;
if (!apiKey) {
  console.error("BDL_API_KEY manque. Voir README.md.");
  process.exit(1);
}

const perMinute = Number(process.env.BDL_REQUESTS_PER_MINUTE) || 50;
const api = createClient(apiKey, { perMinute });
const now = new Date();
const prev = JSON.parse(await readFile(FILE, "utf8"));
const season = prev.meta.saison;

async function save(data) {
  const problems = check(data);
  if (problems.length) throw new Error(`Fichier non publié :\n- ${problems.join("\n- ")}`);
  const tmp = new URL("wemby_data.json.tmp", FILE);
  await writeFile(tmp, stringify(data));
  await rename(tmp, FILE);
  await archiveForecasts(data, now);
}

console.log(`Saison ${season}-${String(season + 1).slice(2)}`);
const games = await api.all("/v1/games", { "seasons[]": season });
console.log(`${games.length} matchs`);

let players, stats, injuries;
try {
  players = await api.all("/v1/players/active");
  injuries = await api.all("/v1/player_injuries");
  stats = await api.all("/v1/stats", { "seasons[]": season });
} catch (e) {
  if (!(e instanceof TierError)) throw e;
  console.warn(`${e.message}\nSeul le calendrier est mis à jour. Les statistiques demandent l'offre ALL-STAR.`);
  await save({ ...prev, schedule: buildSchedule(prev.schedule, games, now.getTime()) });
  process.exit(0);
}
console.log(`${players.length} joueurs, ${stats.length} lignes de statistiques, ${injuries.length} blessures`);

const me = stats.map((r) => r.player).find((p) => key(`${p.first_name} ${p.last_name}`) === "victorwembanyama");
if (!me) throw new Error("Aucune ligne de statistiques pour Wembanyama");
const quarters = [];
for (const period of [1, 2, 3, 4]) quarters.push(await api.all("/v1/stats", { "seasons[]": season, "player_ids[]": me.id, period }));

// Play-by-play : seulement avec l'offre GOAT
let plays, shots;
const counted = new Set(countedGames(games, prev.meta.exclusions).map((g) => g.id));
const withBlocks = stats.filter((r) => r.player.id === me.id && counted.has(r.game.id) && minutes(r.min) > 0 && r.blk > 0).map((r) => r.game.id);
try {
  const p = new Map(), s = new Map();
  for (const id of withBlocks) {
    p.set(id, await api.all("/v1/plays", { game_id: id }));
    s.set(id, await api.all("/nba/v1/shot_charts", { "game_ids[]": id }));
  }
  plays = p;
  shots = s;
  console.log(`Play-by-play de ${p.size} matchs`);
} catch (e) {
  if (!(e instanceof TierError)) throw e;
  console.warn("Play-by-play indisponible avec cette offre : la liste des joueurs contrés reste celle du dernier import.");
}

const { data, warnings } = build(prev, { players, games, stats, quarters, injuries, plays, shots }, now);
for (const w of warnings) console.warn(`Attention : ${w}`);
await save(data);
const line = data.seasons.at(-1);
console.log(`Publié : ${line.contres} contres en ${line.matchs} matchs, ${data.leagueProfiles.length} profils, ${data.schedule.length} matchs à venir.`);
