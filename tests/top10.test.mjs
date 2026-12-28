// Le classement est éditorial, mais chaque entrée doit désigner un contre réel des données.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { key } from "../lib/format.ts";
import { LANGS } from "../lib/i18n.ts";
import { clipIndex, impactPoint, TIMES } from "../lib/top10.ts";

const read = async (p) => JSON.parse(await readFile(new URL(`../${p}`, import.meta.url), "utf8"));
const [top, data, overrides, ids] = await Promise.all(["public/data/top10_blocks.json", "public/data/wemby_data.json", "public/data/video_overrides.json", "lib/nbaIds.json"].map(read));

test("dix rangs, de 10 à 1", () => assert.deepEqual(top.map((b) => b.rank), [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]));

test("chaque entrée correspond à un contre des données", () => {
  for (const b of top) {
    const c = data.clips[clipIndex(data, b)];
    assert.ok(c, `#${b.rank} introuvable`);
    assert.deepEqual([b.date, b.opponent], [c.date, c.opponent]);
    // 1,8 m de tolérance : les positions 2026-27, encore estimées, seront remplacées par celles de la NBA.
    const [x, y] = b.biomechanics.tacticalCoordinates.shooter;
    assert.ok(Math.hypot(x - c.x, y - c.y) < 60, `#${b.rank} : position du tir`);
    assert.ok(overrides[b.videoOverrideKey], `#${b.rank} : ${b.videoOverrideKey}`);
    assert.equal(b.victimId, ids[key(b.victim)]);
  }
  assert.equal(new Set(top.map((b) => clipIndex(data, b))).size, 10);
});

test("textes dans les six langues, mesures signalées comme estimées", () => {
  for (const b of top) {
    for (const f of ["title", "category", "whyChosen"]) for (const l of LANGS) assert.ok(b[f][l]?.trim(), `#${b.rank} ${f} ${l}`);
    const m = b.biomechanics;
    assert.equal(m.estimated, true);
    assert.ok(m.maxReach > 3 && m.maxReach < 4 && m.reactionTime > 0 && m.reactionTime < 0.4 && m.closingSpeed < 30 && m.verticalLeap < 100);
  }
});

test("le contact a lieu entre le tireur et le panier", () => {
  for (const { biomechanics: { tacticalCoordinates: { shooter: s } } } of top) assert.ok(Math.hypot(...impactPoint(s)) < Math.hypot(...s));
  const t = Object.values(TIMES);
  assert.deepEqual(t, [...t].sort((a, b) => a - b));
});
