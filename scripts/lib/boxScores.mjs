// public/data/box_scores.json : feuille de match de chaque rencontre jouée par Wembanyama. Clé : YYYY-MM-DD-OPP, comme dans video_overrides.json.
const ABBR = { NY: "NYK", NO: "NOP", GS: "GSW", SA: "SAS", UTAH: "UTA", WSH: "WAS" };
export const espnTeam = (a) => ABBR[a] ?? a;
/** Jour du match aux États-Unis */
export const espnDay = (t) => new Date(t).toLocaleDateString("en-CA", { timeZone: "America/New_York" });
/** Ordre de `spurs` et `opp` */
const TEAM = ["fieldGoalPct", "threePointFieldGoalPct", "totalRebounds", "assists", "blocks", "pointsInPaint", "totalTurnovers"];

const number = (x, what) => { const n = x === "" || x == null ? NaN : Number(x); if (!Number.isFinite(n)) throw new Error(`${what} manque dans la feuille de match`); return n; };
const pair = (x, what) => String(x).split("-").map((n) => number(n, what));

/** Résumé ESPN d'un match terminé → une entrée du fichier */
export function boxOf(summary, wembyId) {
  const sides = summary.header.competitions[0].competitors, spurs = sides.find((c) => c.team.abbreviation === "SA"), opp = sides.find((c) => c !== spurs);
  if (!spurs || !summary.header.competitions[0].status?.type?.completed) throw new Error("match pas terminé");
  const team = (c) => { const list = summary.boxscore.teams.find((t) => t.team.id === c.team.id).statistics; return TEAM.map((n) => Math.round(number(list.find((s) => s.name === n)?.displayValue, n))); };
  const { labels, athletes } = summary.boxscore.players.find((p) => p.team.id === spurs.team.id).statistics[0];
  const rows = athletes.filter((a) => a.stats?.length).map((a) => ({ id: a.athlete.id, name: a.athlete.displayName, s: Object.fromEntries(labels.map((l, i) => [l, a.stats[i]])) })), w = rows.find((r) => r.id === wembyId)?.s;
  if (!w) throw new Error("Wembanyama n'a pas joué");
  const main = (s) => ["PTS", "REB", "AST"].map((l) => number(s[l], l));
  return {
    home: spurs.homeAway === "home" ? 1 : 0,
    score: [spurs, opp].map((c) => number(c.score, "score")),
    periods: [spurs, opp].map((c) => c.linescores.map((l) => number(l.displayValue, "période"))),
    wemby: { min: Math.round(number(w.MIN, "MIN")), pts: main(w)[0], reb: main(w)[1], ast: main(w)[2], blk: number(w.BLK, "BLK"), stl: number(w.STL, "STL"), fg: pair(w.FG, "FG"), tp: pair(w["3PT"], "3PT"), ft: pair(w.FT, "FT"), pm: number(w["+/-"], "+/-") },
    spurs: team(spurs), opp: team(opp),
    best: rows.map((r) => [r.name, ...main(r.s)]).sort((a, b) => b[1] - a[1] || b[2] - a[2]).slice(0, 5),
  };
}

export function checkBoxes(boxes, data) {
  const games = new Map(data.games.map((g) => [`${g[0]}-${g[1]}`, g[2]])), problems = [], total = (x) => x.reduce((a, b) => a + b, 0);
  for (const [key, b] of Object.entries(boxes)) {
    const ok = (test, text) => { if (!test) problems.push(`${key} : ${text} (box_scores.json)`); }, { pts, fg, tp, ft } = b.wemby;
    ok(games.has(key), "ce match n'est pas dans wemby_data.json");
    ok(!games.has(key) || games.get(key) === b.wemby.blk, `${b.wemby.blk} contres au lieu de ${games.get(key)}`);
    ok(b.score[0] !== b.score[1] && b.periods.every((p, i) => p.length >= 4 && total(p) === b.score[i]), "le score ne correspond pas aux périodes");
    ok(2 * fg[0] + tp[0] + ft[0] === pts, "les points de Wembanyama ne correspondent pas à ses tirs");
    ok(b.spurs.length === TEAM.length && b.opp.length === TEAM.length && b.best.length === 5, "statistiques d'équipe incomplètes");
  }
  return problems;
}

/** Une ligne par match, le plus récent d'abord */
export const stringifyBoxes = (boxes) => `{\n${Object.entries(boxes).sort(([a], [b]) => (a < b ? 1 : -1)).map(([k, b]) => `${JSON.stringify(k)}: ${JSON.stringify(b)}`).join(",\n")}\n}\n`;
