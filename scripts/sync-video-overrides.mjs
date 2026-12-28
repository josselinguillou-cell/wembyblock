#!/usr/bin/env node
// Complète public/data/video_overrides.json : nouveaux matchs, nouveaux contres, vidéos trouvées par le robot.
//   npm run videos:sync
import { readFile, writeFile } from "node:fs/promises";
import { checkOverrides, stringifyOverrides, syncOverrides, TESTED } from "./lib/videoOverrides.mjs";

const file = (name) => new URL(`../public/data/${name}`, import.meta.url);
const data = JSON.parse(await readFile(file("wemby_data.json"), "utf8"));
const old = JSON.parse(await readFile(file("video_overrides.json"), "utf8").catch((e) => { if (e.code === "ENOENT") return "{}"; throw e; }));
const next = syncOverrides(data, old), problems = checkOverrides(next, data);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
await writeFile(file("video_overrides.json"), stringifyOverrides(next));
const games = Object.entries(next).filter(([k]) => k !== TESTED).map(([, g]) => g), blocks = games.flatMap((g) => g.blocks);
console.log(`${games.length} matchs, dont ${games.filter((g) => Object.values(g.sources).some(Boolean)).length} avec une vidéo ; ${blocks.length} contres, dont ${blocks.filter((b) => b.defaultStartTime != null || Object.values(b.startTimes).some((t) => t != null)).length} calés.`);
