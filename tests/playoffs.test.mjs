import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { key } from "../scripts/lib/names.mjs";

const read = async (p) => JSON.parse(await readFile(new URL(`../${p}`, import.meta.url), "utf8"));
const p = await read("lib/playoffs.json"), d = await read("public/data/wemby_data.json");

test("playoffs : totaux et record identiques à ceux de wemby_data.json", () => {
  const n = p.games.map((g) => g.blk), best = p.games.find((g) => g.blk === Math.max(...n));
  assert.equal(n.reduce((a, b) => a + b), d.meta.playoffs.contres);
  assert.deepEqual([best.blk, best.date, best.opponent], [d.meta.playoffs.record, d.meta.playoffs.recordDate, d.meta.playoffs.recordAdversaire]);
});

test("playoffs : chaque match a le détail de ses contres, sur des joueurs connus", () => {
  const known = new Set([...d.victims, ...d.untouchables].map((v) => key(v.nom)));
  p.games.forEach((g, i) => assert.equal(p.blocks.filter((b) => b[0] === i).length, g.blk, g.date));
  for (const b of p.blocks) assert.ok(known.has(key(b[3])), b[3]);
});

test("playoffs : résultats compatibles avec le score de chaque série", () => {
  for (const s of p.series) {
    const g = p.games.filter((x) => x.round === s.round), won = g.filter((x) => x.us > x.them).length;
    assert.ok(g.every((x) => x.opponent === s.opponent && x.us !== x.them));
    assert.ok(won <= s.won && g.length - won <= s.lost && Math.max(s.won, s.lost) === 4);
  }
});
