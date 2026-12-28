import assert from "node:assert/strict";
import test from "node:test";
import { adminPassword, clearFailures, createSession, recordFailure, samePassword, SESSION_S, tooMany, validSession } from "../lib/adminAuth.ts";
import { changed, draftOf, nbaExtraSearch, readDraft, seconds, youtubeId } from "../lib/adminVideos.ts";

test("identifiant YouTube tiré d'une adresse", () => {
  const id = "jVzL9SO-Q7Q";
  for (const t of [id, ` ${id} `, `https://www.youtube.com/watch?v=${id}`, `https://youtube.com/watch?list=x&v=${id}&t=42s`, `youtube.com/watch?v=${id}`, `https://youtu.be/${id}?si=abc`, `https://m.youtube.com/shorts/${id}`, `https://www.youtube-nocookie.com/embed/${id}`, `https://www.youtube.com/live/${id}?feature=share`]) assert.equal(youtubeId(t), id, t);
  for (const t of ["", "abc", `${id}x`, `https://exemple.fr/watch?v=${id}`, `https://youtube.com.exemple.fr/watch?v=${id}`, "https://youtu.be/", "https://www.youtube.com/@NBA"]) assert.equal(youtubeId(t), null, t);
});

test("recherche du résumé sur NBA Extra", () => {
  const words = (team) => { const u = new URL(nbaExtraSearch(team)); assert.equal(u.origin + u.pathname, "https://www.youtube.com/channel/UCcMGbm0EYWh1SZZ8MsM75tw/search"); return u.searchParams.get("query"); };
  assert.equal(words("New York Knicks"), "Résumé Spurs Knicks");
  assert.equal(words("Portland Trail Blazers"), "Résumé Spurs Blazers");
  assert.equal(words("Philadelphia 76ers"), "Résumé Spurs Sixers");
});

test("temps saisi", () => {
  for (const [t, s] of [["83", 83], ["83s", 83], ["1:23", 83], ["1m23s", 83], ["1:02:03", 3723], ["0", 0], ["", null], ["1:75", null], ["-5", null], ["abc", null]]) assert.equal(seconds(t), s, t);
});

test("saisie d'un match", () => {
  const per = (x) => ({ fr: null, en: null, es: null, pt: null, zh: null, ja: null, ...x });
  const game = { sources: per({ en: "jVzL9SO-Q7Q" }), blocks: [{ id: "1-2", quarter: 1, clock: "1:00", victimName: "X", defaultStartTime: null, startTimes: per({ en: 0 }) }] }, d = draftOf(game);
  assert.equal(changed(game, d), false);
  d.times["1-2"].en = "1:23"; d.sources.fr = "https://youtu.be/jVzL9SO-Q7Q";
  assert.equal(changed(game, d), true);
  const { edit, errors } = readDraft(d);
  assert.deepEqual([errors, edit.times["1-2"].en, edit.sources.fr], [0, 83, "jVzL9SO-Q7Q"]);
  d.sources.es = "faux";
  assert.equal(readDraft(d).errors, 1);
});

test("session et mot de passe", () => {
  const p = "un-mot-de-passe-long", now = 1_800_000_000_000, s = createSession(p, now);
  assert.ok(validSession(s, p, now));
  assert.ok(!validSession(s, p, now + SESSION_S * 1000), "expirée");
  assert.ok(!validSession(s, "un-autre-mot-de-passe", now), "mot de passe changé");
  assert.ok(!validSession(s.replace(/^\d+/, (x) => String(+x + 9999)), p, now), "date falsifiée");
  for (const t of [undefined, "", "1.a", `${s}x`]) assert.ok(!validSession(t, p, now));
  assert.ok(!validSession(s, null, now));
  assert.ok(samePassword(p, p) && !samePassword("", p));
  process.env.ADMIN_PASSWORD = "court"; assert.equal(adminPassword(), null);
  process.env.ADMIN_PASSWORD = p; assert.equal(adminPassword(), p);
  for (let i = 0; i < 5; i++) { assert.ok(!tooMany("a", now)); recordFailure("a", now); }
  assert.ok(tooMany("a", now) && !tooMany("b", now) && !tooMany("a", now + 16 * 60_000));
  clearFailures("a"); assert.ok(!tooMany("a", now));
});
