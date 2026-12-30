import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import test from "node:test";
import { applyJobs, checkJobs, jobOf, JOBS } from "../scripts/lib/blockJobs.mjs";

const block = (id, quarter = 1, clock = "1:00") => ({ id, quarter, clock }), games = { "2026-01-02-NYK": { blocks: [block("a"), block("b", 2)] } };

test("classer, changer et retirer un job", () => {
  const one = applyJobs({}, { "2026-01-02-NYK": { a: "videur", inconnu: "videur" }, "2020-01-01-XXX": { a: "videur" } }, games);
  assert.deepEqual(one, { "2026-01-02-NYK": { a: "videur" } });
  assert.deepEqual(applyJobs(one, { "2026-01-02-NYK": { b: "livreur" } }, games), { "2026-01-02-NYK": { a: "videur", b: "livreur" } }, "les autres contres sont gardés");
  assert.deepEqual(applyJobs(one, { "2026-01-02-NYK": { a: null } }, games), {});
});

test("un job suit le contre quand son identifiant NBA arrive", () => {
  const old = { "q1-1:00": "videur" }, b = block("a");
  assert.equal(jobOf(old, b), "videur");
  assert.deepEqual(applyJobs({ "2026-01-02-NYK": old }, { "2026-01-02-NYK": { a: "livreur" } }, games), { "2026-01-02-NYK": { a: "livreur" } });
  assert.equal(jobOf(undefined, b), "");
});

test("contrôle du fichier", () => {
  assert.deepEqual(checkJobs({ "2026-01-02-NYK": Object.fromEntries(JOBS.map(([id], i) => [`x${i}`, id])) }), []);
  assert.equal(checkJobs({ "2026-01-02-NYK": { a: "pilote" } }).length, 1);
  assert.equal(checkJobs([]).length, 1);
});

test("le tri n'est lu que par l'admin", () => {
  const root = new URL("../", import.meta.url), files = (d) => readdirSync(new URL(d, root)).flatMap((f) => (statSync(new URL(`${d}/${f}`, root)).isDirectory() ? files(`${d}/${f}`) : [`${d}/${f}`]));
  const users = ["app", "components", "hooks", "lib"].flatMap(files).filter((f) => /\.tsx?$/.test(f) && /block_?jobs/i.test(readFileSync(new URL(f, root), "utf8")));
  assert.deepEqual(users.sort(), ["app/api/admin/save-videos/route.ts", "components/admin/Editor.tsx"]);
});
