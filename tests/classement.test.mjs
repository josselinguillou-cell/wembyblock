import assert from "node:assert/strict";
import test from "node:test";
process.env.KV_REST_API_URL = "https://exemple.invalid";
process.env.KV_REST_API_TOKEN = "essai";
const c = await import("../lib/classement.ts");

test("note sur 1 000", () => {
  for (const [jeu, { parfait }] of Object.entries(c.JEUX)) assert.deepEqual([c.noteDe(jeu, parfait), c.noteDe(jeu, parfait * 1.2), c.noteDe(jeu, -50), c.noteDe(jeu, parfait / 2)], [1000, 1000, 0, 500]);
  assert.equal(c.netPossible("videur", 362), true);
  for (const n of [900, NaN, Infinity, "300", null, -9999]) assert.equal(c.netPossible("videur", n), false, String(n));
});

test("pseudos", () => {
  for (const p of ["Zoé", "Bob_92", "Jean Mi", "文班亚", "Constance", "Analyste"]) assert.deepEqual(c.lirePseudo(` ${p} `), { pseudo: p });
  for (const p of ["ab", "treizelettres", "con", "C0n", "Put@in", "Pu-tain", "<b>", "__a", "Wemby", "nazi88", 12, null]) assert.ok("erreur" in c.lirePseudo(p), String(p));
  assert.equal(c.cleDe("Éric-92"), c.cleDe("eric 92"));
});

test("jeton de partie : signé, propre au jeu, ni trop tôt ni trop tard", () => {
  const t = Date.now(), j = c.ouvrePartie("videur", t);
  assert.equal(c.litPartie(j, "videur", t + 5_000), null);
  assert.match(c.litPartie(j, "videur", t + 40_000), /^[\w-]{12}$/);
  assert.equal(c.litPartie(j, "caissier", t + 40_000), null);
  assert.equal(c.litPartie(j.replace(/\d{10}/, "1000000000"), "videur", t + 40_000), null);
  assert.equal(c.litPartie(j, "videur", t + 3_700_000), null);
});

test("session et retour", () => {
  const id = c.idDe("123"), s = c.creeSession(id);
  assert.equal(c.litSession(s), id);
  assert.equal(c.litSession(s.replace(id, c.idDe("124"))), null);
  assert.equal(c.litSession(s, Date.now() + (c.SESSION_S + 5) * 1000), null);
  assert.equal(c.retourSur("/jeux/jeu.html"), "/jeux/jeu.html");
  for (const r of ["https://exemple.fr", "//exemple.fr/jeux/jeu.html", "/jeux/../fr", null]) assert.equal(c.retourSur(r), "/jeux/classement.html");
});

test("base trouvée malgré un préfixe choisi dans Vercel", () => {
  const { KV_REST_API_URL: u, KV_REST_API_TOKEN: t } = process.env;
  Object.assign(process.env, { GOOGLE_CLIENT_ID: "i", GOOGLE_CLIENT_SECRET: "s" });
  delete process.env.KV_REST_API_URL; delete process.env.KV_REST_API_TOKEN;
  process.env.SCORES_KV_REST_API_READ_ONLY_TOKEN = "lecture";
  assert.equal(c.ouvert(), false);
  Object.assign(process.env, { SCORES_KV_REST_API_URL: u, SCORES_KV_REST_API_TOKEN: t });
  assert.equal(c.ouvert(), true);
});

test("fermé en ligne sans accord explicite", () => {
  process.env.VERCEL_ENV = "production";
  assert.equal(c.ouvert(), false);
  process.env.CLASSEMENT = "1";
  assert.equal(c.ouvert(), true);
});
