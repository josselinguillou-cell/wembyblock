import assert from "node:assert/strict";
import test from "node:test";
import { fillDraft, videoId } from "../lib/adminVideos.ts";
import { sourcesOf, watchUrl } from "../lib/videoSources.ts";
import { ageRange, blockStarts, chaptersOf, findVideos, rank } from "../scripts/lib/autoFind.mjs";
import { checkOverrides, fillGame, recentGames, syncOverrides } from "../scripts/lib/videoOverrides.mjs";

const team = "New York Knicks", date = "2026-12-25", at = Date.parse("2026-12-26T02:00:00Z"), id = (c) => c.repeat(11), BV = "BV1gA2WzHE6T";
const per = (x = {}) => ({ fr: null, us: null, en: null, es: null, pt: null, zh: null, ja: null, ...x });
const v = (title, x = {}) => ({ id: title, title, description: "", published: at, duration: 600, ...x });
const best = (...list) => rank(list, team, date)[0]?.title;

test("choix de la vidéo du bon match", () => {
  const full = "SPURS at KNICKS | FULL GAME HIGHLIGHTS | December 25, 2026";
  assert.equal(best(v("Final 3:47 WILD ENDING Spurs vs Knicks | December 25, 2026"), v(`EXTENDED: ${full}`), v(full)), full);
  assert.equal(best(v("Résumé : SPURS @ KNICKS, WEMBY de retour au GARDEN pour NOËL")), "Résumé : SPURS @ KNICKS, WEMBY de retour au GARDEN pour NOËL");
  assert.equal(best(v("【41得点＆13リバウンド】ビクター・ウェンバンヤマが圧巻のダブルダブル！", { description: "スパーズはニックスと対戦" })), "【41得点＆13リバウンド】ビクター・ウェンバンヤマが圧巻のダブルダブル！");
  assert.equal(best(v("统治攻防！文班亚马爆砍41分13篮板带领马刺复仇尼克斯")), "统治攻防！文班亚马爆砍41分13篮板带领马刺复仇尼克斯");
  for (const [why, wrong] of Object.entries({
    "autre adversaire": v("SPURS at NETS | FULL GAME HIGHLIGHTS"), "autre match des Knicks": v("Résumé : KNICKS @ HEAT"), "soirée entière": v("NBA Recap of the Night", { description: "0:00 Spurs - Knicks" }),
    "adversaire absent": v("Wembanyama domina otra vez"), "trop tard": v(full, { published: at + 9 * 864e5 }), "avant le match": v(full, { published: at - 3 * 864e5 }), "soirée entière, en espagnol": v("Wembanyama y Brunson brillaron | Resultados Resumen NBA (25/dic/2026)", { description: "Spurs vs Knicks" }), "trop court": v(full, { duration: 130 }), "actions de Wembanyama": v("ビクター・ウェンバンヤマが圧巻のダブルダブル！", { description: "スパーズはニックスと対戦", duration: 308 }), "ses actions": v("WEMBANYAMA face aux Knicks : 41 points | Ses HIGHLIGHTS !", { duration: 186 }), "actions, en chinois": v("统治攻防！文班亚马爆砍41分带领马刺复仇尼克斯", { duration: 107 }), "match entier": v(full, { duration: 5500 }),
  })) assert.equal(best(wrong), undefined, why);
});

test("âge affiché par YouTube", () => {
  for (const [t, low, high] of [["2 days ago", 1.9, 3], ["2d ago", 1.9, 3], ["Streamed 5 months ago", 147, 186], ["6mo ago", 176, 217], ["3 weeks ago", 19, 28], ["1 year ago", 347, 732]]) { const [a, b] = ageRange(t); assert.ok(Math.abs(a - low) < 1 && Math.abs(b - high) < 1, `${t} : ${a} ${b}`); }
  assert.equal(ageRange("hier"), null);
});

test("chapitres : départ 5 s avant le contre", () => {
  const blocks = [{ id: "a", victimName: "Karl-Anthony Towns" }, { id: "b", victimName: "Mikal Bridges" }];
  assert.deepEqual(chaptersOf("Résumé\n0:00 Intro\n(1:02:03) Fin\nScore 93-91\n12:30 - Wemby"), [{ title: "Intro", start: 0 }, { title: "Fin", start: 3723 }, { title: "Wemby", start: 750 }]);
  assert.deepEqual(blockStarts("0:03 Wembanyama blocks Towns\n2:10 Huge Wemby block on Bridges", blocks), { a: 0, b: 125 });
  assert.deepEqual(blockStarts("1:00 Tapón de Wembanyama a Bridges", blocks), { b: 55 });
  assert.deepEqual(blockStarts("1:00 Toco de Wembanyama\n2:00 Toco do Wemby", blocks), { a: 55, b: 115 });
  assert.deepEqual(blockStarts("1:00 ウェンバンヤマのブロック\n2:00 ウェンバンヤマがブロック", blocks), { a: 55, b: 115 });
  assert.deepEqual(blockStarts("1:00 Contre de Wemby\n2:00 Le contre énorme de Wembanyama", blocks), { a: 55, b: 115 });
  // « contre » au sens de « face à », autre contreur, nombre différent : rien n'est deviné.
  for (const d of ["1:00 Wemby contre les Knicks\n2:00 Wemby contre New York Knicks", "1:00 Towns blocks Castle\n2:00 Robinson block", "1:00 Wemby block"]) assert.deepEqual(blockStarts(d, blocks), {}, d);
});

/** Remplace le réseau le temps d'un essai */
async function online(answer, run) {
  const real = globalThis.fetch, calls = [];
  globalThis.fetch = async (url, o) => { calls.push([new URL(url), o]); return answer(new URL(url)); };
  try { return [await run(), calls]; } finally { globalThis.fetch = real; }
}
const bili = (list) => Response.json({ code: 0, data: { result: list } });
const NBA = { mid: 1744580599, author: "NBA", bvid: BV, title: '统治攻防！<em class="keyword">文班亚马</em>爆砍41分带领马刺复仇尼克斯', description: "", pubdate: at / 1000, duration: "10:47" };

test("API YouTube et Bilibili", async () => {
  const [found, calls] = await online((u) => {
    if (u.hostname === "api.bilibili.com") return bili([{ ...NBA, mid: 1, bvid: "BV1aaaaaaaaa" }, NBA]);
    if (u.pathname.endsWith("/search")) return Response.json({ items: [{ id: { videoId: id("x") } }, { id: { videoId: id("e") } }] });
    return Response.json({ items: [["x", "SPURS at NETS | FULL GAME HIGHLIGHTS"], ["e", "SPURS at KNICKS | FULL GAME HIGHLIGHTS | December 25, 2026"]].map(([c, title]) => ({ id: id(c), snippet: { title, channelTitle: "NBA", description: "1:00 Wemby blocks Towns", publishedAt: new Date(at).toISOString() }, contentDetails: { duration: "PT17M9S" } })) });
  }, () => findVideos({ team, date, blocks: [{ id: "a", victimName: "Karl-Anthony Towns" }], regions: ["us", "zh"], key: "cle" }));
  assert.deepEqual([found.us.id, found.us.starts, found.zh.id, found.zh.title], [id("e"), { a: 55 }, BV, "统治攻防！文班亚马爆砍41分带领马刺复仇尼克斯"]);
  assert.ok(calls.every(([u]) => !u.href.includes("cle")), "la clé ne doit pas figurer dans l'adresse");
  assert.equal(calls.find(([u]) => u.pathname.endsWith("/search"))[0].searchParams.get("channelId"), "UCWJ2lWNubArHWmf3FIHbfcQ");
  assert.equal(calls.find(([u]) => u.pathname.endsWith("/search"))[0].searchParams.get("regionCode"), "US");
});

test("fr : Prime Video Sport France quand NBA Extra n'a que les actions de Wembanyama", async () => {
  const PRIME = "UCAbK-X3uoh2v9ytK4K0J3_Q", item = (c, title, channelTitle, duration) => ({ id: id(c), snippet: { title, channelTitle, description: "", publishedAt: new Date(at).toISOString() }, contentDetails: { duration } });
  const [found, calls] = await online((u) => {
    if (u.pathname.endsWith("/search")) return Response.json({ items: [{ id: { videoId: id(u.searchParams.get("channelId") === PRIME ? "p" : "w") } }] });
    return Response.json({ items: [u.searchParams.get("id") === id("p") ? item("p", "🏀 KNICKS vs SPURS | LE RÉSUMÉ COMPLET DU MATCH", "Prime Video Sport France", "PT10M12S") : item("w", "WEMBY face aux KNICKS : 41 points", "NBA Extra", "PT3M4S")] });
  }, () => findVideos({ team, date, regions: ["fr"], key: "cle" }));
  assert.deepEqual([found.fr.id, found.fr.channel, calls.length], [id("p"), "Prime Video Sport France", 4]);
});

test("sans clé : pages publiques de YouTube", async () => {
  const video = (c, title, age = "2 days ago") => ({ videoRenderer: { videoId: id(c), title: { runs: [{ text: title }] }, lengthText: { simpleText: "10:03" }, publishedTimeText: { simpleText: age } } });
  const [found, calls] = await online((u) => {
    if (u.pathname === "/watch") return new Response(`<script>var ytInitialPlayerResponse = ${JSON.stringify({ videoDetails: { videoId: u.searchParams.get("v"), title: "Résumé : SPURS @ KNICKS", author: "NBA Extra", channelId: "UCcMGbm0EYWh1SZZ8MsM75tw", shortDescription: 'Une accolade } et un "guillemet"', lengthSeconds: "603" }, microformat: { playerMicroformatRenderer: { publishDate: new Date(at).toISOString() } } })};var a = {};</script>`);
    return new Response(`<script>var ytInitialData = ${JSON.stringify({ contents: [video("a", "Résumé : KNICKS @ HEAT"), video("b", "Résumé : SPURS @ KNICKS, GAME 4", "9 years ago"), video("c", "Résumé : SPURS @ KNICKS")] })};</script>`);
  }, () => findVideos({ team, date, regions: ["fr"] }));
  assert.equal(found.fr.id, id("c"));
  assert.equal(calls.length, 2, "une recherche et une seule fiche");
  // Fiches illisibles : la page de recherche suffit pour un match récent, pas pour un ancien.
  const recent = new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10), old = new Date(Date.now() - 100 * 864e5).toISOString().slice(0, 10);
  const blind = (day, age) => online((u) => new Response(u.pathname === "/watch" ? "<html></html>" : `<script>var ytInitialData = ${JSON.stringify([video("c", "Résumé : SPURS @ KNICKS", age)]).replace(/^\[/, '{"a":[').replace(/\]$/, "]}")};</script>`), () => findVideos({ team, date: day, regions: ["fr"] }));
  assert.equal((await blind(recent, "1 day ago"))[0].fr.id, id("c"));
  assert.match((await blind(old, "3 months ago"))[0].fr.reason, /YOUTUBE_API_KEY/);
});

test("un refus est signalé sans arrêter les autres régions", async () => {
  const [found] = await online((u) => (u.hostname === "api.bilibili.com" ? new Response("<html>412</html>", { status: 412 }) : u.pathname.endsWith("/search") ? Response.json({ error: { errors: [{ reason: "quotaExceeded" }] } }, { status: 403 }) : null), () => findVideos({ team, date, regions: ["fr", "zh"], key: "cle" }));
  assert.match(found.fr.reason, /Quota/); assert.match(found.zh.reason, /Bilibili refuse/); assert.ok(found.fr.failed && found.zh.failed);
  const [page] = await online(() => new Response("<html>consentement</html>"), () => findVideos({ team, date, regions: ["us"] }));
  assert.match(page.us.reason, /YOUTUBE_API_KEY/);
});

test("Bilibili : identifiant, adresse et flux zh seulement", () => {
  for (const t of [BV, `https://www.bilibili.com/video/${BV}/?spm=1`, `https://player.bilibili.com/player.html?isOutside=true&bvid=${BV}&p=1`]) { assert.equal(videoId(t, "zh"), BV, t); assert.equal(videoId(t, "fr"), null, t); }
  assert.equal(videoId(id("a"), "zh"), id("a"));
  assert.equal(videoId(`https://exemple.fr/${BV}`, "zh"), null);
  assert.equal(watchUrl(BV, 37), `https://www.bilibili.com/video/${BV}/?t=37`);
  const game = (s) => ({ "2026-12-25-NYK": { sources: per(s), blocks: [] } }), data = { games: [["2026-12-25", "NYK"]] };
  assert.deepEqual(checkOverrides(game({ zh: BV }), data), []);
  assert.equal(checkOverrides(game({ fr: BV }), data).length, 1);
  assert.deepEqual(sourcesOf({ overrides: game({ zh: BV, en: id("e") }) }, { date, opponent: "NYK" }).map((s) => s.youtubeId), [id("e"), BV]);
});

test("remplissage : une valeur saisie n'est jamais remplacée", () => {
  const found = { fr: { id: id("f"), starts: { a: 30 } }, en: { id: id("e"), starts: { a: 40 } }, es: { id: null, reason: "" } };
  const draft = { sources: { fr: "", en: id("z"), es: "", pt: "", zh: "", ja: "" }, times: { a: { fr: "", en: "", es: "", pt: "", zh: "", ja: "", default: "" } }, custom: { a: { fr: "", en: "", es: "", pt: "", zh: "", ja: "" } } };
  const r = fillDraft(draft, found);
  assert.deepEqual([r.filled, r.times, r.draft.sources.fr, r.draft.sources.en, r.draft.times.a.fr, r.draft.times.a.en, draft.sources.fr], [["fr"], 1, id("f"), id("z"), "30", "", ""]);
  const g = fillGame({ sources: per({ en: id("z") }), blocks: [{ id: "a", defaultStartTime: null, startTimes: per() }] }, found);
  assert.deepEqual([g.sources, g.blocks[0].startTimes], [per({ fr: id("f"), en: id("z") }), per({ fr: 30 })]);
  // Contre avec sa propre vidéo : un départ repéré dans la vidéo du match ne le concerne pas.
  const own = { ...draft, custom: { a: { ...draft.custom.a, fr: id("d") } } };
  assert.deepEqual([fillDraft(own, found).times, fillDraft(own, found).draft.custom.a.fr], [0, id("d")]);
  assert.deepEqual(fillGame({ sources: per(), blocks: [{ id: "a", defaultStartTime: null, startTimes: per(), customSources: { fr: id("d") } }] }, found).blocks[0].startTimes, per({ en: 40 }));
});

test("pré-remplissage : match joué dans la nuit, avant l'import des statistiques", () => {
  const data = { meta: { dernierMatch: "2026-12-25", exclusions: [{ date: "2026-12-26", equipes: ["SAS", "BOS"] }] }, games: [["2026-12-23", "BKN", 2], ["2026-12-25", "NYK", 0]], clips: [], schedule: [["2026-12-27T01:00Z", "BOS", 0, ""], ["2026-12-30T01:00Z", "MEM", 0, ""], ["2026-12-31T18:00Z", "CHA", 0, ""]] };
  const old = syncOverrides(data), now = new Date("2026-12-30T07:00:00Z");
  assert.deepEqual(recentGames(data, old, now, 8), [{ id: "2026-12-29-MEM", date: "2026-12-29", opponent: "MEM" }, { id: "2026-12-25-NYK", date: "2026-12-25", opponent: "NYK" }, { id: "2026-12-23-BKN", date: "2026-12-23", opponent: "BKN" }]);
  assert.deepEqual(recentGames(data, old, now, 4).map((g) => g.id), ["2026-12-29-MEM"]);
  const filled = { ...old, "2026-12-29-MEM": { sources: per({ en: id("e") }), blocks: [] } };
  assert.deepEqual(checkOverrides(filled, data), []);
  assert.equal(syncOverrides(data, filled)["2026-12-29-MEM"].sources.en, id("e"));
  // Statistiques importées : la fiche reçoit ses contres, ou disparaît s'il n'a pas joué.
  const later = (games) => syncOverrides({ ...data, meta: { dernierMatch: "2026-12-31" }, games: [...data.games, ...games] }, filled);
  assert.equal(later([["2026-12-29", "MEM", 3], ["2026-12-31", "CHA", 1]])["2026-12-29-MEM"].sources.en, id("e"));
  assert.ok(!("2026-12-29-MEM" in later([["2026-12-31", "CHA", 1]])));
});
