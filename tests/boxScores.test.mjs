import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { boxOf, checkBoxes, espnDay, stringifyBoxes } from "../scripts/lib/boxScores.mjs";

const read = async (name) => JSON.parse(await readFile(new URL(`../public/data/${name}`, import.meta.url), "utf8"));

test("box_scores.json : mêmes contres, scores et points cohérents", async () => {
  const [boxes, data] = await Promise.all([read("box_scores.json"), read("wemby_data.json")]);
  assert.deepEqual(checkBoxes(boxes, data), []);
  assert.deepEqual(JSON.parse(stringifyBoxes(boxes)), boxes);
  const key = "2026-12-31-CHA", wrong = (x) => checkBoxes({ [key]: { ...boxes[key], ...x } }, data).length;
  assert.deepEqual([wrong({}), wrong({ score: [116, 93] }), wrong({ wemby: { ...boxes[key].wemby, blk: 5 } }), wrong({ wemby: { ...boxes[key].wemby, pts: 30 } }), wrong({ opp: [1] })], [0, 1, 1, 1, 1]);
});

test("lecture d'une feuille ESPN", () => {
  assert.equal(espnDay("2026-12-30T01:00:00Z"), "2026-12-29", "jour américain");
  const names = ["fieldGoalPct", "threePointFieldGoalPct", "totalRebounds", "assists", "blocks", "pointsInPaint", "totalTurnovers"], side = (id, abbreviation, homeAway, score) => ({ team: { id, abbreviation }, homeAway, score, linescores: [{ displayValue: score }] });
  const match = (completed, stats) => ({
    header: { competitions: [{ status: { type: { completed } }, competitors: [side("30", "CHA", "home", "93"), side("24", "SA", "away", "115")] }] },
    boxscore: { teams: ["30", "24"].map((id) => ({ team: { id }, statistics: names.map((name, i) => ({ name, displayValue: String(i + Number(id)) })) })), players: [{ team: { id: "24" }, statistics: [{ labels: ["MIN", "PTS", "FG", "3PT", "FT", "REB", "AST", "STL", "BLK", "+/-"], athletes: [{ athlete: { id: "1", displayName: "W" }, stats }, { athlete: { id: "2", displayName: "Banc" }, stats: [] }] }] }] },
  });
  const line = ["28", "31", "12-22", "3-7", "4-5", "13", "3", "1", "4", "-2"], box = boxOf(match(true, line), "1");
  assert.deepEqual([box.home, box.score, box.spurs[0], box.opp[6], box.best], [0, [115, 93], 24, 36, [["W", 31, 13, 3]]]);
  assert.deepEqual(box.wemby, { min: 28, pts: 31, reb: 13, ast: 3, blk: 4, stl: 1, fg: [12, 22], tp: [3, 7], ft: [4, 5], pm: -2 });
  assert.throws(() => boxOf(match(false, line), "1"), /pas terminé/);
  assert.throws(() => boxOf(match(true, []), "1"), /n'a pas joué/);
});
