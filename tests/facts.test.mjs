// Résumés écrits dans le HTML des pages : ils doivent dire la même chose que les données.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const D = JSON.parse(await readFile(new URL("../public/data/wemby_data.json", import.meta.url), "utf8"));
const P = JSON.parse(await readFile(new URL("../lib/playoffs.json", import.meta.url), "utf8"));
const page = await readFile(new URL("../lib/facts.ts", import.meta.url), "utf8");
const key = (s) => s.replace(/\s+(Jr\.?|Sr\.?|II|III|IV)$/, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");

test("aucun joueur jamais contré ne figure parmi les joueurs contrés", () => {
  const blocked = new Set(D.victims.filter((v) => v.total).map((v) => key(v.nom)));
  assert.deepEqual(D.untouchables.filter((u) => blocked.has(key(u.nom))).map((u) => u.nom), []);
});

test("les joueurs contrés en playoffs sont écartés de la liste « jamais contrés »", () => {
  const names = new Set(P.blocks.map((b) => key(b[3])));
  assert.ok(D.untouchables.some((u) => names.has(key(u.nom))), "le cas existe dans les données");
  assert.match(page, /!playoffBlocks\(u\.nom\)/);
});

test("le total des saisons est celui des matchs et des joueurs", () => {
  const s = (a) => a.reduce((x, y) => x + y, 0), n = s(D.games.map((g) => g[2]));
  assert.equal(s(D.seasons.map((x) => x.contres)), n);
  assert.equal(s(D.victims.map((v) => v.total)), n);
});
