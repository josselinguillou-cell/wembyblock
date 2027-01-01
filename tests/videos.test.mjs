import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { playlist, regionOrder, sourcesOf } from "../lib/videoSources.ts";
import { applyEdits, checkOverrides, stringifyOverrides, syncOverrides } from "../scripts/lib/videoOverrides.mjs";

const read = async (name) => JSON.parse(await readFile(new URL(`../public/data/${name}`, import.meta.url), "utf8"));
const id = (c) => c.repeat(11), per = (x = {}) => ({ fr: null, en: null, es: null, pt: null, zh: null, ja: null, ...x });

test("ordre des flux selon le pays et la langue", () => {
  const FR = "fr,en,es,pt,ja,zh", EN = "en,fr,es,pt,ja,zh", ES = "es,en,pt,fr,ja,zh", PT = "pt,en,es,fr,ja,zh", JA = "ja,en,zh,fr,es,pt", ZH = "zh,en,ja,fr,es,pt";
  const cas = [
    ["FR", "en", FR], ["BE", "fr", FR], ["CH", "en", FR], ["CA", "fr", FR], ["CA", "en", EN], ["CA", "es", EN], ["ES", "en", ES], ["MX", "es", ES], ["AR", "en", ES],
    ["BR", "pt", PT], ["PT", "en", PT], ["JP", "en", JA], ["CN", "zh", ZH], ["TW", "zh", ZH], ["HK", "en", ZH], ["SG", "en", ZH],
    ["US", "en", EN], ["GB", "en", EN], ["US", "es", EN], ["DE", "en", EN], [null, "ja", JA], [null, "fr", FR], [undefined, "en", EN],
  ];
  for (const [pays, langue, ordre] of cas) assert.equal(regionOrder(pays, langue).join(), ordre, `${pays} ${langue}`);
});

test("sources d'un contre", () => {
  const v = (source, c, starts) => ({ source, youtubeId: id(c), channel: source, title: "", ...(starts ? { starts } : {}) });
  const videos = { "2026-01-13": { videoSources: [v("us_global", "a"), v("europe", "b"), v("br", "c", { "001-7": 37 })] } };
  const clip = { date: "2026-01-13", opponent: "OKC", gameId: "001", eventId: 7, youtubeId: id("a"), startTime: 12 };
  const seen = (d) => sourcesOf(d, clip).map((s) => [s.region, s.youtubeId[0], s.start]);
  // Match absent du fichier : vidéos du robot
  assert.deepEqual(seen({ videos }), [["en", "a", 12], ["pt", "c", 37], [null, "b", null]]);
  // Match présent : le fichier fait foi, avec le départ de secours
  const overrides = { "2026-01-13-OKC": { sources: per({ fr: id("f"), en: id("e"), ja: id("e") }), blocks: [{ id: "001-7", defaultStartTime: 20, startTimes: per({ fr: 0 }) }] } };
  assert.deepEqual(seen({ videos, overrides }), [["fr", "f", 0], ["en", "e", 20], ["ja", "e", 20], [null, "b", null]]);
  const all = sourcesOf({ videos, overrides }, clip), order = (...a) => playlist(all, ...a).map((s) => s.region);
  assert.deepEqual(order(regionOrder("JP", "ja")), ["ja", "fr", null]);
  assert.deepEqual(order(regionOrder("US", "en")), ["en", "fr", null]);
  assert.deepEqual(order(regionOrder("US", "en"), "fr"), ["fr", "en", null]);
  assert.deepEqual(sourcesOf({}, { date: "x", opponent: "OKC", youtubeId: null }), []);
});

test("vidéo dédiée à un contre : lue avant celles du match", () => {
  const clip = { date: "2026-01-13", opponent: "OKC", gameId: "001", eventId: 7 }, block = { id: "001-7", defaultStartTime: null, startTimes: per({ en: 90, fr: 12 }) };
  const with_ = (customSources, sources = per({ fr: id("f"), en: id("e") })) => sourcesOf({ overrides: { "2026-01-13-OKC": { sources, blocks: [{ ...block, customSources }] } } }, clip);
  const seen = (all, order, first) => playlist(all, order, first).map((s) => [s.region, s.youtubeId[0], s.start]), FR = regionOrder("FR", "fr"), JP = regionOrder("JP", "ja");
  // Sa région, puis les autres vidéos dédiées, puis le match. Le départ d'une région ne vaut plus pour la vidéo du match.
  assert.deepEqual(seen(with_({ en: id("c") }), FR), [["en", "c", 90], ["fr", "f", 12], ["en", "e", null]]);
  assert.deepEqual(seen(with_({ en: id("c"), fr: id("d") }), FR), [["fr", "d", 12], ["en", "c", 90], ["fr", "f", null], ["en", "e", null]]);
  assert.deepEqual(seen(with_({ en: id("c"), fr: id("d") }), JP), [["en", "c", 90], ["fr", "d", 12], ["en", "e", null], ["fr", "f", null]]);
  // Un flux choisi à la main ne fait pas quitter la vidéo dédiée.
  assert.deepEqual(seen(with_({ en: id("c") }), FR, "fr")[0], ["en", "c", 90]);
  // Match sans vidéo, champ absent, vide ou identique à la vidéo du match
  assert.deepEqual(seen(with_({ en: id("c") }, per()), FR), [["en", "c", 90]]);
  for (const c of [undefined, {}, per(), { en: id("e") }]) assert.deepEqual(seen(with_(c), FR).sort(), [["en", "e", 90], ["fr", "f", 12]], JSON.stringify(c));
});

test("vidéo dédiée : enregistrée, gardée par la synchronisation, contrôlée", () => {
  const clip = (eventId, clock) => ({ gameId: "001", eventId, date: "2026-01-13", opponent: "OKC", quarter: 1, clock, victimName: "X", youtubeId: id("a"), startTime: 30 });
  const data = { games: [["2026-01-13", "OKC", 2, 2025]], clips: [clip(7, "10:02"), clip(9, "9:58")], videos: {} }, key = "2026-01-13-OKC", first = syncOverrides(data);
  const edit = (custom) => ({ [key]: { sources: first[key].sources, times: {}, custom } }), saved = applyEdits(first, edit({ "001-7": per({ en: id("c") }) }));
  assert.deepEqual(saved[key].blocks.map((b) => b.customSources), [{ en: id("c") }, undefined]);
  assert.ok(!("customSources" in saved[key].blocks[1]), "champ absent quand il est vide");
  assert.deepEqual(JSON.parse(stringifyOverrides(saved)), saved);
  assert.deepEqual(checkOverrides(saved, data), []);
  // Sans aucun départ, la vidéo dédiée reste, et le départ de la vidéo du match ne lui est pas attribué.
  const blank = structuredClone(saved); for (const b of blank[key].blocks) b.startTimes = per();
  assert.deepEqual(syncOverrides(data, blank)[key].blocks.map((b) => [b.customSources?.en, b.startTimes.en]), [[id("c"), null], [undefined, 30]]);
  assert.deepEqual(syncOverrides({ ...data, clips: [clip(9, "9:58")] }, blank)[key].blocks.length, 2, "contre disparu, vidéo gardée");
  // Page ouverte avant l'ajout du champ : rien n'est effacé. Champs vidés : la vidéo dédiée est retirée.
  assert.deepEqual(applyEdits(saved, { [key]: { sources: first[key].sources, times: {} } }), saved);
  assert.deepEqual(applyEdits(saved, edit({ "001-7": per() })), first);
  const wrong = (customSources) => checkOverrides({ [key]: { ...first[key], blocks: [{ ...first[key].blocks[0], customSources }] } }, data).length;
  assert.deepEqual([wrong({ en: id("c"), fr: null }), wrong({ zh: "BV1GVSjzGERi" }), wrong({ fr: "BV1GVSjzGERi" }), wrong({ en: "court" }), wrong({ de: id("c") }), wrong(null), wrong([])], [0, 0, 1, 1, 1, 1, 1]);
});

test("synchronisation : rien de saisi n'est perdu", () => {
  const clip = (eventId, clock) => ({ gameId: "001", eventId, date: "2026-01-13", opponent: "OKC", quarter: 1, clock, victimName: "X", youtubeId: id("a"), startTime: eventId === 7 ? 30 : null });
  const data = { games: [["2026-01-13", "OKC", 2, 2025], ["2026-01-15", "HOU", 0, 2025]], clips: [clip(9, "9:58"), clip(7, "10:02")], videos: { "2026-01-13": { videoSources: [{ source: "us_global", youtubeId: id("a"), starts: { "001-7": 30 } }, { source: "jp", youtubeId: id("j") }] } } };
  const first = syncOverrides(data), key = "2026-01-13-OKC";
  assert.deepEqual(Object.keys(first), ["2026-01-15-HOU", key], "un match sans contre a sa fiche : sa vidéo passe dans Highlights");
  assert.deepEqual(first["2026-01-15-HOU"], { sources: per(), blocks: [] });
  assert.deepEqual(first[key].sources, per({ en: id("a"), ja: id("j") }));
  assert.deepEqual(first[key].blocks.map((b) => [b.id, b.startTimes.en]), [["001-7", 30], ["001-9", null]]);
  first[key].sources.en = id("z"); first[key].blocks[0].startTimes.en = null; first[key].blocks[1].defaultStartTime = 4;
  const again = syncOverrides(data, first);
  assert.equal(again[key].sources.en, id("z"));
  assert.equal(again[key].blocks[0].startTimes.en, null, "le départ d'une autre vidéo ne doit pas revenir");
  assert.equal(again[key].blocks[1].defaultStartTime, 4);
  assert.deepEqual(JSON.parse(stringifyOverrides(again)), again);
  assert.deepEqual(checkOverrides(again, data), []);
  const dated = { ...again, lastTestedAt: "2026-12-28T10:00:00.000Z" };
  assert.deepEqual(JSON.parse(stringifyOverrides(syncOverrides(data, dated))), dated);
  assert.deepEqual(checkOverrides(dated, data), []);
  again[key].sources.fr = "trop-court"; again[key].blocks[0].startTimes.fr = -5;
  assert.equal(checkOverrides(again, data).length, 2);
});

test("video_overrides.json couvre tous les matchs et tous les contres", async () => {
  const [data, o] = await Promise.all([read("wemby_data.json"), read("video_overrides.json")]);
  assert.deepEqual(checkOverrides(o, data), []);
  for (const c of data.clips) assert.ok(o[`${c.date}-${c.opponent}`]?.blocks.some((b) => b.id === (c.eventId != null ? `${c.gameId}-${c.eventId}` : `q${c.quarter}-${c.clock}`)), `${c.date} ${c.gameId}-${c.eventId}`);
});

test("palier non détaillé : ligne provisoire, puis report sur le vrai contre", () => {
  const data = { games: [["2026-11-29", "BOS", 1, 2026]], clips: [], milestones: [{ n: 700, date: "2026-11-29", opponent: "BOS", clip: null }], videos: {} }, key = "2026-11-29-BOS";
  const first = syncOverrides(data);
  assert.deepEqual(first[key].blocks.map((b) => b.id), ["palier-700"]);
  const edited = applyEdits(first, { [key]: { sources: per({ en: id("a") }), times: { "palier-700": { ...per({ en: 37 }), default: null }, inconnu: per() } }, "2020-01-01-XXX": { sources: per(), times: {} } });
  assert.deepEqual(Object.keys(edited), [key]);
  assert.equal(first[key].sources.en, null, "l'original ne change pas");
  assert.equal(sourcesOf({ overrides: edited }, { n: 700, date: "2026-11-29", opponent: "BOS" })[0].start, 37);
  assert.deepEqual(syncOverrides(data, edited), edited);
  const detailed = { ...data, clips: [{ gameId: "002", eventId: 5, date: "2026-11-29", opponent: "BOS", quarter: 2, clock: "3:10", victimName: "X", youtubeId: null, startTime: null }], milestones: [{ ...data.milestones[0], clip: 0 }] };
  assert.deepEqual(syncOverrides(detailed, edited)[key].blocks.map((b) => [b.id, b.startTimes.en]), [["002-5", 37]]);
});
