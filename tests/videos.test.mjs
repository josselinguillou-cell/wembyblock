import assert from "node:assert/strict";
import test from "node:test";
import { playlist, regionPriority, sourcesOf } from "../lib/videoSources.ts";

test("ordre des sources selon le pays et la langue", () => {
  const cas = [
    ["FR", "en-US", "fr,europe,us_global"], ["CA", "fr-CA", "fr,europe,us_global"], ["ES", "en-GB", "es,europe,us_global"], ["MX", "es-MX", "es,europe,us_global"],
    ["DE", "de-DE", "europe,us_global,fr"], ["GB", "en-GB", "europe,us_global,fr"], ["BE", "nl-BE", "europe,us_global,fr"],
    ["US", "en-US", "us_global,europe,fr"], ["CA", "en-CA", "us_global,europe,fr"], [null, null, "us_global,europe,fr"],
    ["BR", "pt-BR", "br,us_global,europe"], ["PT", "pt-PT", "br,europe,us_global"], ["JP", "en-US", "jp,us_global,europe"], ["US", "ja", "jp,us_global,europe"],
    ["TW", "zh-TW", "asia,us_global,europe"], ["SG", "en-SG", "asia,us_global,europe"], ["AU", "zh-CN", "asia,us_global,europe"],
  ];
  for (const [pays, langue, ordre] of cas) assert.equal(regionPriority(pays, langue).join(), ordre, `${pays} ${langue}`);
});

test("sources d'un contre", () => {
  const v = (source, id, starts) => ({ source, youtubeId: id.repeat(11), channel: source, title: "", ...(starts ? { starts } : {}) });
  const d = { videos: { "2026-01-13": { videoSources: [v("us_global", "a"), v("europe", "b"), v("fr", "c", { "001-7": 37 }), v("asia", "b")] } } };
  const clip = { date: "2026-01-13", gameId: "001", eventId: 7, youtubeId: "z".repeat(11), startTime: 12 }, all = sourcesOf(d, clip);
  assert.deepEqual(all.map((s) => [s.source, s.youtubeId[0], s.start]), [["us_global", "z", 12], ["europe", "b", null], ["fr", "c", 37], ["asia", "b", null]]);
  assert.deepEqual(playlist(all, ["fr", "europe", "us_global"]).map((s) => s.source), ["fr", "europe", "us_global"]);
  assert.deepEqual(playlist(all, ["asia", "us_global", "europe"]).map((s) => s.source), ["asia", "us_global"]);
  assert.deepEqual(playlist(all.slice(2, 3), ["us_global", "europe"]).map((s) => s.source), ["fr"]);
  assert.deepEqual(sourcesOf({}, { date: "x", youtubeId: null }), []);
  assert.equal(sourcesOf({}, { date: "x", youtubeId: "y".repeat(11) })[0].start, null);
});
