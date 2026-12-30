// Bilan du Radar : la prévision comparée doit être celle d'avant le match.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { usDate } from "../lib/forecast.ts";
import { addForecasts } from "../scripts/archive-radar.mjs";

const read = async (p) => JSON.parse(await readFile(new URL(`../public/data/${p}`, import.meta.url), "utf8"));
const D = await read("wemby_data.json"), kept = await read("radar_forecasts.json");
const game = (iso, opp = "CHA") => ({ ...D, schedule: [[iso, opp, 0, ""]] });

test("chaque prévision gardée date d'avant le match", () => {
  for (const [date, f] of Object.entries(kept)) assert.ok(usDate(f.at) <= date && f.players.length > 5, date);
});

test("une prévision n'est ni créée ni modifiée après le coup d'envoi", () => {
  const iso = "2026-12-31T18:00Z", before = addForecasts({}, game(iso), new Date("2026-12-31T17:59Z"));
  assert.deepEqual(Object.keys(before), ["2026-12-31"]);
  const changed = { ...game(iso), leagueProfiles: D.leagueProfiles.map((p) => ({ ...p, paintFGA_per36: 1 })) };
  assert.deepEqual(addForecasts(before, changed, new Date("2026-12-31T18:01Z")), before);
  assert.notDeepEqual(addForecasts(before, changed, new Date("2026-12-31T17:59Z")), before);
  assert.deepEqual(addForecasts({}, game(iso), new Date("2026-12-31T18:01Z")), {});
});

test("un match tardif garde sa date américaine", () => {
  assert.deepEqual(Object.keys(addForecasts({}, game("2026-12-30T01:00Z", "MEM"), new Date("2026-12-29T11:00Z"))), ["2026-12-29"]);
});
