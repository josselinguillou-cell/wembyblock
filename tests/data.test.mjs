// Lance : npm test. L'API est simulée, aucune clé n'est nécessaire.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createClient, TierError } from "../scripts/lib/bdl.mjs";
import { build, check, clockSeconds, countedGames, derive, gameBlocks, injury, minutes, returnDate, stringify } from "../scripts/lib/build.mjs";
import { key } from "../scripts/lib/names.mjs";

const prev = JSON.parse(await readFile(new URL("../public/data/wemby_data.json", import.meta.url), "utf8"));
const SEASON = prev.meta.saison;
const WEMBY = 1, NOW = new Date("2027-03-20T12:00:00Z");

/** Une fausse saison : les matchs déjà publiés, plus un match à venir et un nouveau match à 3 contres. */
function fakeApi() {
  const names = [...new Set(prev.leagueProfiles.map((p) => p.team)), "SAS"];
  const teams = Object.fromEntries(names.map((abbreviation, i) => [abbreviation, { id: abbreviation === "SAS" ? 27 : i + 100, abbreviation }]));
  const split = (n) => { const [f, ...l] = n.split(" "); return { first_name: f, last_name: l.join(" ") }; };
  const pos = { PG: "G", SG: "G", SF: "F", PF: "F", C: "C" };
  const players = [
    { id: WEMBY, first_name: "Victor", last_name: "Wembanyama", position: "C", team: teams.SAS },
    ...prev.leagueProfiles.map((p, i) => ({ id: i + 10, ...split(p.name), position: pos[p.pos] ?? "F", team: teams[p.team] })),
    { id: 9000, first_name: "Recrue", last_name: "Inconnue", position: "G", team: teams.MEM },
  ];
  const published = prev.games.filter((g) => g[3] === SEASON);
  const list = [...published, ["2027-03-18", "MEM", 3, SEASON]];
  const games = [], stats = [], plays = new Map(), shots = new Map();
  list.forEach(([date, opp, blk], i) => {
    const id = 5000 + i;
    games.push({ id, date, season: SEASON, status: "Final", status_state: "final", postseason: false, datetime: `${date}T23:59:00.000Z`, home_team: teams.SAS, visitor_team: teams[opp], home_team_score: 110, visitor_team_score: 100 });
    const row = (player, over) => ({ player, team: player.team, game: { id }, min: "30", pts: 20, reb: 5, blk: 0, stl: 1, fga: 15, fgm: 7, fg3a: 5, fg3m: 2, ...over });
    stats.push(row(players[0], { blk, min: "32:30" }));
    const rivals = players.filter((p) => p.team.abbreviation === opp).slice(0, 9);
    for (const p of rivals) stats.push(row(p));
    plays.set(id, [
      { text: "Victor Wembanyama makes layup", participants: [WEMBY], period: 1, clock: "9:00" },
      { text: `${rivals[0].last_name} blocks Victor Wembanyama's layup`, participants: [WEMBY, rivals[0].id], period: 1, clock: "8:00" },
      ...Array.from({ length: blk }, (_, n) => ({ text: `Victor Wembanyama blocks ${rivals[n % 9].last_name}'s layup`, participants: [rivals[n % 9].id, WEMBY], period: (n % 4) + 1, clock: n % 2 ? "4:3" + n : "53.4", home_score: 100, away_score: 98 })),
    ]);
    shots.set(id, plays.get(id).slice(2).map((p, n) => ({ id: id * 100 + n, player_id: p.participants[0], period: p.period, clock: p.clock, made: false, shot_value: 2, coordinate_x: 26, coordinate_y: 3, shot_zone_basic: "Restricted Area" })));
  });
  // Finale de NBA Cup : à exclure des statistiques
  const cup = prev.meta.exclusions[0];
  games.push({ id: 7000, date: cup.date, status_state: "final", postseason: false, home_team: teams.SAS, visitor_team: teams.BOS });
  stats.push({ player: players[0], team: teams.SAS, game: { id: 7000 }, min: "39", blk: 9, fga: 1, fgm: 1, fg3a: 0, fg3m: 0, pts: 2, reb: 1, stl: 0 });
  games.push({ id: 8000, date: "2027-03-22", status_state: "scheduled", status: "7:00 pm ET", datetime: "2027-03-23T00:00:00.000Z", home_team: teams.OKC, visitor_team: teams.SAS });
  const injuries = [
    { player: players[0], status: "Out", return_date: "Mar 25", description: "Wembanyama (ankle) will not play" },
    { player: players[1], status: "Day-To-Day", return_date: "Mar 21", description: "questionable with a knee issue" },
  ];
  const quarters = [1, 2, 3, 4].map((q) =>
    list.map(([, , blk], i) => ({ player: players[0], game: { id: 5000 + i }, min: "8:07", blk: Array.from({ length: blk }, (_, n) => (n % 4) + 1).filter((x) => x === q).length })),
  );
  return { players, games, stats, injuries, quarters, plays, shots };
}
const base = prev.seasons.find((s) => s.annee === SEASON);

test("le fichier publié est cohérent", () => assert.deepEqual(check(prev), []));

test("formats de l'API", () => {
  assert.equal(minutes("35:30"), 35.5);
  assert.equal(minutes("30"), 30);
  assert.equal(minutes(null), 0);
  assert.equal(clockSeconds("11:39"), 699);
  assert.equal(clockSeconds("53.4"), 53);
  assert.equal(clockSeconds(null), null);
  assert.equal(returnDate("Dec 29", "2026-12-27"), "2026-12-29");
  assert.equal(returnDate("Jan 10", "2026-12-27"), "2027-01-10");
  assert.equal(returnDate("Dec 20", "2026-12-27"), "2026-12-20");
  assert.equal(key("Jusuf Nurkić"), key("Jusuf Nurkic"));
  assert.equal(key("Herb Jones"), key("Herbert Jones"));
  assert.deepEqual(injury({ status: "Out", return_date: "Dec 29", description: "left ankle sprain" }, "2026-12-27"), ["O", "2026-12-29", "cheville"]);
  assert.equal(injury({ status: "Probable", description: "x" }, "2026-12-27"), null);
});

test("offre ALL-STAR : statistiques à jour, victimes inchangées", () => {
  const { plays, shots, ...raw } = fakeApi();
  const { data } = build(prev, raw, NOW);
  assert.deepEqual(check(data), []);
  const line = data.seasons.at(-1);
  assert.equal(line.matchs, base.matchs + 1);
  assert.equal(line.contres, base.contres + 3); // la finale de NBA Cup ne compte pas
  assert.equal(data.meta.victimesAu, prev.meta.victimesAu);
  assert.equal(data.blocks.length, prev.blocks.length);
  // Le détail importé remplace les totaux par quart-temps.
  assert.deepEqual(data.quarters2026, [0, 0, 0, 0]);
  assert.deepEqual(data.schedule[0].slice(0, 3), ["2027-03-23T00:00Z", "OKC", 0]);
  assert.deepEqual(data.wembanyama.statut, "O");
  assert.ok(data.untouchables.some((u) => u.nom === "Recrue Inconnue"));
  assert.ok(data.leagueProfiles.find((p) => p.name === "Recrue Inconnue").partEstimee);
});

test("offre GOAT : chaque contre est attribué", () => {
  const { data, warnings } = build(prev, fakeApi(), NOW);
  assert.deepEqual(warnings, []);
  assert.deepEqual(check(data), []);
  const line = data.seasons.at(-1);
  assert.equal(data.blocks.filter((b) => data.games[b[0]][3] === SEASON).length, line.contres);
  assert.equal(data.victims.reduce((a, v) => a + v.total, 0), data.seasons.reduce((a, s) => a + s.contres, 0));
  assert.ok(data.victims.every((v) => v.c2026 === 0));
  assert.equal(data.meta.victimesAu, "2027-03-18");
  assert.deepEqual(data.blocks.at(-1).slice(3, 6), [10, 30, 0]);
  // Une seconde exécution donne le même résultat
  assert.equal(stringify(build(data, fakeApi(), NOW).data), stringify(data));
  // Sans play-by-play le lendemain, le détail est conservé
  const { plays, shots, ...raw } = fakeApi();
  const later = build(data, raw, NOW).data;
  assert.deepEqual(check(later), []);
  assert.deepEqual(later.blocks, data.blocks);
});

test("play-by-play incomplet : rien n'est attribué au hasard", () => {
  const raw = fakeApi();
  raw.plays.get(raw.games[0].id).pop();
  const { data, warnings } = build(prev, raw, NOW);
  assert.equal(warnings.length, 1);
  assert.equal(data.blocks.length, prev.blocks.length);
  assert.deepEqual(check(data), []);
  assert.equal(gameBlocks({ plays: [], shots: [], meId: 1, opponents: new Set(), expected: 1 }), null);
});

test("clips : identifiants conservés, compteurs et duels recalculés", () => {
  const { data } = build(prev, fakeApi(), NOW);
  assert.equal(data.clips.length, data.blocks.length);
  assert.deepEqual(data.clips.slice(0, 627), prev.clips.slice(0, 627));
  assert.equal(data.clips.at(-1).gameId, null);
  assert.equal(data.careerHighGames.length, 5);
  assert.equal(data.careerHighGames[0].clips.length, 10);
  assert.equal(data.rivals.length, 5);
  assert.deepEqual(data.milestones.slice(0, 4), prev.milestones.slice(0, 4));
  assert.equal(data.blockRace.length, 4);
  for (const r of data.rivals.filter((x) => x.saison)) assert.equal(r.saison.victoires, r.saison.matchs);
});

test("le fichier produit par le robot Python passe les mêmes contrôles", async (t) => {
  let text;
  try {
    text = await readFile(new URL(".fusion.json", import.meta.url), "utf8");
  } catch {
    return t.skip("lancer d'abord npm run test:python");
  }
  assert.deepEqual(check(JSON.parse(text)), []);
});

test("une réponse amputée est refusée", () => {
  const raw = fakeApi();
  raw.stats = raw.stats.slice(0, 40);
  assert.throws(() => build(prev, raw, NOW), /Régression/);
});

test("matchs exclus", () => {
  const { games } = fakeApi();
  assert.ok(!countedGames(games, prev.meta.exclusions).some((g) => g.id === 7000 || g.id === 8000));
});

test("client : pagination, attente et offre insuffisante", async () => {
  const calls = [];
  const sleep = async () => {};
  const replies = [
    { status: 429, body: {} },
    { status: 200, body: { data: [1, 2], meta: { next_cursor: 7 } } },
    { status: 200, body: { data: [3], meta: {} } },
  ];
  const fetchImpl = async (url, o) => {
    calls.push([url, o.headers.Authorization]);
    const r = replies.shift();
    return { ok: r.status === 200, status: r.status, json: async () => r.body };
  };
  const api = createClient("cle", { fetchImpl, sleep, perMinute: 1e9 });
  assert.deepEqual(await api.all("/v1/games", { "seasons[]": 2026 }), [1, 2, 3]);
  assert.match(calls[2][0], /seasons%5B%5D=2026&per_page=100&cursor=7/);
  assert.equal(calls[0][1], "cle");
  const denied = createClient("cle", { fetchImpl: async () => ({ ok: false, status: 401 }), sleep, perMinute: 1e9 });
  await assert.rejects(denied.all("/v1/stats"), TierError);
});

test("saisons : les quatre saisons, dont celle en cours, avec leur nom et leurs moyennes", () => {
  assert.deepEqual(prev.seasons.slice(0, 4).map((s) => s.season), ["2023-24", "2024-25", "2025-26", "2026-27"]);
  assert.equal(prev.seasons.at(-1).annee, prev.meta.saison);
  const broken = structuredClone(prev);
  broken.seasons.at(-1).season = "2026-2027";
  assert.ok(check(broken).some((p) => p.includes('"2026-27"')));
  assert.ok(check({ ...structuredClone(prev), seasons: prev.seasons.slice(0, -1) }).some((p) => p.includes("saison en cours")));
});

test("contres 2026-27 : tous détaillés, nommés et placés sur le demi-terrain", () => {
  const clips = prev.clips.filter((c) => c.season === "2026-27");
  assert.equal(clips.length, base.contres);
  assert.ok(clips.every((c) => c.x != null && c.y != null && c.victimName));
  for (const [date, opponent, n] of prev.games.filter((g) => g[3] === SEASON)) assert.equal(clips.filter((c) => c.date === date && c.opponent === opponent).length, n, `${date} ${opponent}`);
  const wrong = structuredClone(prev), c = wrong.clips.find((x) => x.estimated && x.shotType === "3PT");
  c.x = 0; c.y = 100;
  assert.ok(check(wrong).some((p) => p.includes("position estimée")));
  // Une vraie position fait tomber la mention.
  const i = prev.clips.findIndex((x) => x.estimated), later = structuredClone(prev);
  later.blocks[i][3] += 1;
  derive(later, prev);
  assert.ok(!("estimated" in later.clips[i]) && later.clips[i + 1].estimated);
});
