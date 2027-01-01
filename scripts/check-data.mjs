#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { checkJobs } from "./lib/blockJobs.mjs";
import { checkBoxes } from "./lib/boxScores.mjs";
import { check } from "./lib/build.mjs";
import { checkOverrides } from "./lib/videoOverrides.mjs";
const read = async (name) => JSON.parse(await readFile(new URL(`../public/data/${name}`, import.meta.url), "utf8"));
const data = await read("wemby_data.json");
const problems = [...check(data), ...checkOverrides(await read("video_overrides.json"), data), ...checkBoxes(await read("box_scores.json"), data), ...checkJobs(JSON.parse(await readFile(new URL("../data/block_jobs.json", import.meta.url), "utf8")))];
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`wemby_data.json est cohérent (${data.leagueProfiles.length} profils, ${data.updatedAt}).`);
