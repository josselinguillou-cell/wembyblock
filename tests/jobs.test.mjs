import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { at, jobImage, JOBS, SOON } from "../lib/jobs.ts";
import { segmentAt } from "../lib/jobPlayer.ts";

const M = JSON.parse(await readFile(new URL("../messages/fr.json", import.meta.url), "utf8")).jobs;

test("chaque job a son dessin, son nom et ses textes", () => {
  for (const id of [...JOBS.map((j) => j.id), ...SOON]) { assert.ok(existsSync(new URL(`../public${jobImage(id)}`, import.meta.url)), id); assert.ok(M[id].name, id); }
  for (const j of JOBS) {
    assert.ok(M[j.id].line);
    for (const f of [j.rest, ...j.facts, ...(j.track ? [j.track.before] : [])]) {
      assert.ok(M.f[f.n]?.n ?? M[f.n], `${j.id} : ${f.n}`);
      if (f.t) assert.ok(M.f[f.t].t, `${j.id} : ${f.t}`);
      if (f.m.key) assert.ok(M.m[f.m.key], f.m.key);
    }
  }
});

test("relevés : une courbe par passage, dans l'ordre et dans ses bornes", () => {
  for (const { id, facts, track } of JOBS) {
    if (!track) continue;
    for (const list of [track.ball, track.feet]) {
      assert.equal(list.length, track.segs.length);
      list.forEach((c, n) => { assert.ok(c.every((p, i) => !i || p[0] > c[i - 1][0]), id); assert.equal(c[0][0], track.segs[n][0]); assert.equal(c.at(-1)[0], track.segs[n][1]); });
    }
    assert.ok(facts.every((f, i) => f.at != null && (!i || f.at > facts[i - 1].at)), id);
    // Au ralenti (quatre fois moins vite), chaque chiffre doit avoir le temps d'être lu.
    if (id !== "videur") assert.ok(facts.every((f, i) => (facts[i + 1]?.at ?? track.segs.at(-1)[1] + 0.1) - f.at > 0.26), `${id} : chiffres trop rapprochés`);
    for (const b of track.blocks) assert.ok(at(track.ball[segmentAt(track.segs, b)], b) > 3, `${id} : contre à ${b}`);
  }
});
