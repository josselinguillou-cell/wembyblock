// Les quatre catégories de l'onglet « Les Intouchables ».
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { faced } from "../lib/untouchables.ts";

const base = { nom: "X", poste: "C", equipe: "MEM", statut: "S", matchs: 1, minutes: 0, tirs: 0, raquette: 0 };
const cats = (o) => faced({ ...base, ...o }).cats.join();

test("seuils des catégories", () => {
  assert.equal(cats({ minutes: 1, tirs: 1 }), "survivors");
  assert.equal(cats({ minutes: 0.9, tirs: 1 }), "");
  assert.equal(cats({ minutes: 60, tirs: 9 }), "survivors");
  assert.equal(cats({ minutes: 50, tirs: 9, saison: { matchs: 1, minutes: 10.1, tirs: 0 } }), "survivors,elite");
  assert.equal(cats({ minutes: 5 }), "noShot");
  assert.equal(cats({ statut: "J" }), "notMet");
  assert.equal(cats({ equipe: null }), "", "sans équipe : plus un joueur actif");
  assert.equal(cats({ statut: "A", m26: 1 }), "", "croisé sans minutes connues : on ne dit pas qu'il ne l'a jamais croisé");
});

test("aucun joueur contré parmi les intouchables", async () => {
  const D = JSON.parse(await readFile(new URL("../public/data/wemby_data.json", import.meta.url), "utf8")), blocked = new Set(D.victims.filter((v) => v.total).map((v) => v.nom));
  assert.deepEqual(D.untouchables.filter((u) => blocked.has(u.nom)), []);
  assert.ok(D.untouchables.map(faced).some((u) => u.cats.includes("elite")));
});
