#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { check } from "./lib/build.mjs";
const data = JSON.parse(await readFile(new URL("../public/data/wemby_data.json", import.meta.url), "utf8"));
const problems = check(data);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`wemby_data.json est cohérent (${data.leagueProfiles.length} profils, ${data.updatedAt}).`);
