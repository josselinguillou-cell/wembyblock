import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { adminPassword, clearFailures, createSession, recordFailure, samePassword, SESSION_S, tooMany, validSession } from "../lib/adminAuth.ts";
import { changed, draftOf, isCustom, readDraft, seconds, videoOf, videoSearch, youtubeId } from "../lib/adminVideos.ts";

test("identifiant YouTube tiré d'une adresse", () => {
  const id = "jVzL9SO-Q7Q";
  for (const t of [id, ` ${id} `, `https://www.youtube.com/watch?v=${id}`, `https://youtube.com/watch?list=x&v=${id}&t=42s`, `youtube.com/watch?v=${id}`, `https://youtu.be/${id}?si=abc`, `https://m.youtube.com/shorts/${id}`, `https://www.youtube-nocookie.com/embed/${id}`, `https://www.youtube.com/live/${id}?feature=share`]) assert.equal(youtubeId(t), id, t);
  for (const t of ["", "abc", `${id}x`, `https://exemple.fr/watch?v=${id}`, `https://youtube.com.exemple.fr/watch?v=${id}`, "https://youtu.be/", "https://www.youtube.com/@NBA"]) assert.equal(youtubeId(t), null, t);
});

test("recherche de la vidéo d'un match, par région", () => {
  const words = (region, team, date = "2026-12-25") => { const u = new URL(videoSearch(region, team, date).url); return [u.origin + u.pathname, u.searchParams.get(region === "zh" ? "keyword" : "query")]; };
  const channel = (id) => `https://www.youtube.com/channel/${id}/search`, knicks = "New York Knicks";
  assert.deepEqual(words("fr", knicks), [channel("UCAbK-X3uoh2v9ytK4K0J3_Q"), "Spurs Knicks résumé complet du match"]);
  assert.deepEqual(words("us", knicks), [channel("UCWJ2lWNubArHWmf3FIHbfcQ"), "Spurs Knicks Full Game Highlights December 25, 2026"]);
  assert.deepEqual(words("es", knicks), [channel("UCaAliIxQQlrKfrkYucaScYw"), "Spurs Knicks"]);
  assert.deepEqual(words("pt", knicks), [channel("UCsiCOcr5SZAWlJMfcw9P__w"), "Spurs Knicks"]);
  assert.deepEqual(words("ja", knicks), [channel("UCPVpbXIiIDwDKVvu68-Vb-A"), "スパーズ ニックス"]);
  assert.deepEqual(words("zh", knicks), ["https://search.bilibili.com/video", "NBA官方 马刺 尼克斯 文班亚马 集锦"]);
  assert.equal(new URL(videoSearch("en", knicks, "2026-12-25").url).href, "https://www.youtube.com/results?search_query=Spurs+Knicks+highlights+December+25%2C+2026");
  assert.equal(words("fr", "Portland Trail Blazers")[1], "Spurs Blazers résumé complet du match");
  assert.equal(words("fr", "Philadelphia 76ers")[1], "Spurs Sixers résumé complet du match");
  const { teams } = JSON.parse(readFileSync(new URL("../public/data/wemby_data.json", import.meta.url), "utf8"));
  for (const [code, team] of Object.entries(teams)) if (code !== "SAS") for (const region of ["ja", "zh"]) assert.doesNotMatch(words(region, team)[1].replace("NBA", ""), /[a-z]/i, `${team} sans nom ${region}`);
});

test("temps saisi", () => {
  for (const [t, s] of [["83", 83], ["83s", 83], ["1:23", 83], ["1m23s", 83], ["1:02:03", 3723], ["0", 0], ["", null], ["1:75", null], ["-5", null], ["abc", null]]) assert.equal(seconds(t), s, t);
});

test("saisie d'un match", () => {
  const per = (x) => ({ fr: null, us: null, en: null, es: null, pt: null, zh: null, ja: null, ...x });
  const game = { sources: per({ en: "jVzL9SO-Q7Q" }), blocks: [{ id: "1-2", quarter: 1, clock: "1:00", victimName: "X", defaultStartTime: null, startTimes: per({ en: 0 }) }] }, d = draftOf(game);
  assert.equal(changed(game, d), false);
  d.times["1-2"].en = "1:23"; d.sources.fr = "https://youtu.be/jVzL9SO-Q7Q";
  assert.equal(changed(game, d), true);
  const { edit, errors } = readDraft(d);
  assert.deepEqual([errors, edit.times["1-2"].en, edit.sources.fr], [0, 83, "jVzL9SO-Q7Q"]);
  d.sources.es = "faux";
  assert.equal(readDraft(d).errors, 1);
});

test("saisie d'une vidéo dédiée à un contre", () => {
  const per = (x) => ({ fr: null, us: null, en: null, es: null, pt: null, zh: null, ja: null, ...x }), main = "jVzL9SO-Q7Q", own = "sY4YGMW77oA";
  const block = { id: "1-2", quarter: 1, clock: "1:00", victimName: "X", defaultStartTime: null, startTimes: per() }, game = { sources: per({ en: main }), blocks: [block] }, d = draftOf(game);
  assert.deepEqual([changed(game, d), isCustom(d, "1-2"), videoOf(d, "1-2", "en"), videoOf(d, "1-2", "zh")], [false, false, main, null]);
  d.custom["1-2"].en = `https://youtu.be/${own}?t=3`; d.custom["1-2"].zh = "https://www.bilibili.com/video/BV1GVSjzGERi/";
  assert.deepEqual([changed(game, d), isCustom(d, "1-2"), videoOf(d, "1-2", "en")], [true, true, own]);
  assert.deepEqual(readDraft(d).edit.custom, { "1-2": per({ en: own, zh: "BV1GVSjzGERi" }) });
  d.custom["1-2"] = { ...d.custom["1-2"], en: main, zh: "" };
  assert.equal(isCustom(d, "1-2"), false, "même vidéo que le match");
  d.custom["1-2"].fr = "BV1GVSjzGERi";
  assert.equal(readDraft(d).errors, 1, "Bilibili hors de zh");
  assert.equal(changed({ ...game, blocks: [{ ...block, customSources: { fr: own } }] }, draftOf({ ...game, blocks: [{ ...block, customSources: { fr: own } }] })), false);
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
