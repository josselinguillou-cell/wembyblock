// Les trois dictionnaires doivent rester alignés : mêmes clés, mêmes variables, mêmes balises.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createI18n, LANGS, pickLang } from "../lib/i18n.ts";

const read = async (p) => JSON.parse(await readFile(new URL(p, import.meta.url), "utf8"));
const M = Object.fromEntries(await Promise.all(LANGS.map(async (l) => [l, await read(`../messages/${l}.json`)])));
const flat = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (typeof v === "string" ? [[p + k, v]] : flat(v, `${p}${k}.`)));
const marks = (s) => [...new Set([...s.matchAll(/\{(\w+)[,}]/g)].map((m) => m[1]))].sort().join() + [...s.matchAll(/<(\w+)>.*?<\/\1>/g)].map((m) => m[1]).sort().join();

test("mêmes clés, variables et balises dans les trois langues", () => {
  const fr = new Map(flat(M.fr));
  for (const l of ["en", "es"]) {
    const other = new Map(flat(M[l]));
    assert.deepEqual([...other.keys()].sort(), [...fr.keys()].sort());
    for (const [k, v] of fr) assert.equal(marks(other.get(k)), marks(v), `${l} : ${k}`);
  }
  for (const l of LANGS) for (const [k, v] of flat(M[l])) if (k !== "legal.courtesy") assert.ok(v.trim(), `${l} : ${k} est vide`);
});

test("chaque motif de blessure des données est traduit", async () => {
  const D = await read("../public/data/wemby_data.json");
  const robot = await readFile(new URL("../scripts/lib/build.mjs", import.meta.url), "utf8");
  const parts = [...robot.slice(robot.indexOf("const PARTS"), robot.indexOf("const MONTHS")).matchAll(/\/i, "([^"]+)"/g)].map((m) => m[1]);
  assert.ok(parts.length > 15);
  for (const m of [...parts, D.wembanyama.motif, ...D.leagueProfiles.map((p) => p.blessure?.[2])].filter(Boolean)) assert.ok(M.en.injury[m] && M.es.injury[m], m);
});

test("langue du navigateur", () => {
  assert.equal(pickLang("fr-FR,fr;q=0.9,en;q=0.8"), "fr");
  assert.equal(pickLang("es-MX,es;q=0.9,en;q=0.8"), "es");
  assert.equal(pickLang("de-DE,de;q=0.9,es;q=0.4,fr;q=0.7"), "fr");
  assert.equal(pickLang("fr;q=0, es;q=0.2"), "es");
  for (const h of ["de-DE,de", "*", "", null, undefined]) assert.equal(pickLang(h), "en");
});

test("formats, pluriels et rangs", () => {
  const [fr, en, es] = LANGS.map((l) => createI18n(l, M[l]));
  assert.deepEqual([fr, en, es].map((i) => i.num(3.488, 2)), ["3,49", "3.49", "3,49"]);
  assert.deepEqual([fr, en, es].map((i) => i.pct(24.4, 1)), ["24,4\u00a0%", "24.4%", "24,4\u00a0%"]);
  assert.deepEqual([fr, en, es].map((i) => i.tr("common.blocks", { n: 1 })), ["1 contre", "1 block", "1 tapón"]);
  assert.deepEqual([fr, en, es].map((i) => i.tr("common.blocks", { n: 7 })), ["7 contres", "7 blocks", "7 tapones"]);
  assert.deepEqual([1, 2, 3, 11, 22, 113].map((n) => en.ord(n)), ["1st", "2nd", "3rd", "11th", "22nd", "113th"]);
  assert.deepEqual([1, 2, 3, 13, 100].map((n) => es.ord(n, true)), ["1.er", "2.º", "3.er", "13.º", "100.º"]);
  assert.deepEqual([fr, en, es].map((i) => i.day("2026-12-25")), ["25 déc. 2026", "Dec 25, 2026", "25 dic 2026"]);
  assert.deepEqual([fr, en].map((i) => i.dist(3, 0)), ["3 m", "10 ft"]);
});
