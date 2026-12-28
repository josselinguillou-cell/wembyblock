// Construit le nouveau wemby_data.json à partir de l'ancien et des réponses de l'API.
// Fonctions pures : aucun accès réseau ici, tout est testé dans tests/.
import { key, slug } from "./names.mjs";

export const EAST = new Set("ATL BOS BKN CHA CHI CLE DET IND MIA MIL NYK ORL PHI TOR WAS".split(" "));
const ARENAS = {
  ATL: "State Farm Arena, Atlanta", BOS: "TD Garden, Boston", BKN: "Barclays Center, Brooklyn",
  CHA: "Spectrum Center, Charlotte", CHI: "United Center, Chicago", CLE: "Rocket Arena, Cleveland",
  DAL: "American Airlines Center, Dallas", DEN: "Ball Arena, Denver", DET: "Little Caesars Arena, Detroit",
  GSW: "Chase Center, San Francisco", HOU: "Toyota Center, Houston", IND: "Gainbridge Fieldhouse, Indianapolis",
  LAC: "Intuit Dome, Inglewood", LAL: "Crypto.com Arena, Los Angeles", MEM: "FedExForum, Memphis",
  MIA: "Kaseya Center, Miami", MIL: "Fiserv Forum, Milwaukee", MIN: "Target Center, Minneapolis",
  NOP: "Smoothie King Center, La Nouvelle-Orléans", NYK: "Madison Square Garden, New York",
  OKC: "Paycom Center, Oklahoma City", ORL: "Kia Center, Orlando", PHI: "Xfinity Mobile Arena, Philadelphie",
  PHX: "Mortgage Matchup Center, Phoenix", POR: "Moda Center, Portland", SAC: "Golden 1 Center, Sacramento",
  SAS: "Frost Bank Center, San Antonio", TOR: "Scotiabank Arena, Toronto", UTA: "Delta Center, Salt Lake City",
  WAS: "Capital One Arena, Washington",
};
const POS5 = { G: "SG", F: "SF", C: "C", "G-F": "SG", "F-G": "SF", "F-C": "PF", "C-F": "C" };
const POS3 = { PG: "G", SG: "G", SF: "F", PF: "F", C: "C" };

export const sum = (a) => a.reduce((x, y) => x + y, 0);
const round = (n, d = 0) => Math.round(n * 10 ** d) / 10 ** d;
const fullName = (p) => `${p.first_name} ${p.last_name}`.trim();

/** « 35 », « 35:12 » ou vide → minutes décimales */
export function minutes(min) {
  if (min == null || min === "") return 0;
  const [m, s = 0] = String(min).split(":").map(Number);
  return (m || 0) + (s || 0) / 60;
}

/** « 11:39 » ou « 53.4 » → secondes entières, null si absent */
export function clockSeconds(clock) {
  if (clock == null || clock === "") return null;
  const [a, b] = String(clock).split(":").map(Number);
  return Math.floor(b === undefined ? a : a * 60 + b);
}

export const isFinal = (g) => (g.status_state ? g.status_state === "final" : g.status === "Final");

/** Matchs de saison régulière terminés, hors matchs exclus des statistiques (finale de NBA Cup). */
export function countedGames(games, exclusions = []) {
  return games.filter(
    (g) =>
      isFinal(g) &&
      !g.postseason &&
      !["preseason", "playin", "playoffs"].includes(g.season_type) &&
      !exclusions.some(
        (x) => x.date === g.date.slice(0, 10) && x.equipes.includes(g.home_team.abbreviation) && x.equipes.includes(g.visitor_team.abbreviation),
      ),
  );
}

/** Vidéo us_global du match */
const mainVideo = (D, date) => D.videos?.[date]?.videoSources?.find((s) => s.source === "us_global")?.youtubeId;

const PARTS = [
  [/achill/i, "tendon d’Achille"], [/hamstring/i, "ischio-jambiers"], [/ankle/i, "cheville"], [/knee|acl|mcl|menisc|patell/i, "genou"],
  [/calf/i, "mollet"], [/groin|adductor/i, "aine"], [/quad|thigh/i, "cuisse"], [/hip/i, "hanche"], [/back|spine|lumbar/i, "dos"],
  [/shoulder|rotator|labrum/i, "épaule"], [/elbow/i, "coude"], [/wrist/i, "poignet"], [/hand|finger|thumb/i, "main"],
  [/foot|toe|plantar|metatars/i, "pied"], [/concuss|head/i, "commotion"], [/ill|flu|sick|virus/i, "malade"], [/rest|management/i, "repos"],
  [/personal/i, "raisons personnelles"], [/abdom|oblique|core/i, "abdominaux"], [/rib|chest|pector/i, "thorax"], [/eye|nose|face/i, "visage"],
];
const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");

/** « Dec 29 » → « 2026-12-29 » (l'année suivante si la date est passée depuis plus de quatre mois) */
export function returnDate(text, today) {
  if (/^\d{4}-\d{2}-\d{2}/.test(text ?? "")) return text.slice(0, 10);
  const m = /^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2})$/.exec((text ?? "").trim());
  const month = m ? MONTHS.indexOf(m[1].toLowerCase()) : -1;
  if (month < 0) return today;
  const at = (y) => `${y}-${String(month + 1).padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  const year = Number(today.slice(0, 4));
  return Date.parse(today) - Date.parse(at(year)) > 120 * 864e5 ? at(year + 1) : at(year);
}

/** → [O forfait | Q incertain, retour estimé, motif] */
export function injury(row, today) {
  const status = row.status ?? "";
  if (/probable|available|active/i.test(status) && !/inactive/i.test(status)) return null;
  // Le premier membre cité dans la description est en général le motif.
  const text = row.description ?? "";
  const hits = PARTS.map(([re, fr]) => [text.search(re), fr]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0]);
  return [/^out|inactive/i.test(status) ? "O" : "Q", returnDate(row.return_date, today), hits[0]?.[1] ?? "motif non précisé"];
}

/** Additionne les lignes de statistiques par joueur */
function totals(rows) {
  const by = new Map();
  for (const r of rows) {
    const m = minutes(r.min);
    if (!m) continue;
    const t = by.get(r.player.id) ?? { id: r.player.id, gp: 0, min: 0, pts: 0, reb: 0, ast: 0, blk: 0, stl: 0, fga: 0, fgm: 0, a3: 0, m3: 0 };
    t.gp++; t.min += m; t.pts += r.pts ?? 0; t.reb += r.reb ?? 0; t.ast += r.ast ?? 0; t.blk += r.blk ?? 0; t.stl += r.stl ?? 0;
    t.fga += r.fga ?? 0; t.fgm += r.fgm ?? 0; t.a3 += r.fg3a ?? 0; t.m3 += r.fg3m ?? 0;
    by.set(r.player.id, t);
  }
  return by;
}

/** Nom d'une saison, partout sous la forme 2026-27 */
const seasonName = (y) => `${y}-${String(y + 1).slice(2)}`;

/** Rang et percentile parmi les joueurs qualifiés */
function percentiles(by, meId, maxGames) {
  const min = Math.max(5, Math.round((maxGames * 40) / 82));
  const all = [...by.values()].filter((t) => t.gp >= min);
  const me = by.get(meId);
  if (!me || me.gp < min) return null;
  const rank = (list, f, digits) => {
    const x = f(me), v = list.map(f);
    return [round(x, digits), v.filter((y) => y > x).length + 1, round((100 * v.filter((y) => y < x).length) / v.length, 1), v.length];
  };
  const share = maxGames / 82;
  const shooters = (k, n) => all.filter((t) => t[k] >= n * share);
  if (me.fga < 300 * share || me.a3 < 100 * share) return null;
  return {
    min,
    pts: rank(all, (t) => t.pts / t.gp, 1), reb: rank(all, (t) => t.reb / t.gp, 1),
    blk: rank(all, (t) => t.blk / t.gp, 1), stl: rank(all, (t) => t.stl / t.gp, 1),
    fg: rank(shooters("fga", 300), (t) => (100 * t.fgm) / t.fga, 1), tp: rank(shooters("a3", 100), (t) => (100 * t.m3) / t.a3, 1),
  };
}

const ZONES = { "Restricted Area": 0, "In The Paint (Non-RA)": 1, "Mid-Range": 2, "Above the Break 3": 3, "Left Corner 3": 3, "Right Corner 3": 3, Backcourt: 3 };

/**
 * Contres d'un match, avec victime, chrono et position.
 * Renvoie null si le compte ne tombe pas juste : on préfère ne rien écrire plutôt qu'attribuer un contre au hasard.
 */
export function gameBlocks({ plays, shots, meId, opponents, expected }) {
  const out = [];
  const used = new Set();
  for (const p of plays) {
    if (!/block/i.test(p.text ?? "") || !(p.participants ?? []).includes(meId)) continue;
    // Le contreur doit être Wembanyama, pas la victime.
    if (!/wembanyama\s+blocks|block(?:ed)?\s+by\s+(?:victor\s+|v\.\s*)?wembanyama|wembanyama\s+block\b/i.test(p.text)) continue;
    const victims = p.participants.filter((id) => id !== meId && opponents.has(id));
    if (victims.length !== 1) return null;
    const secs = clockSeconds(p.clock);
    if (secs == null) return null;
    const shot = shots
      .filter((s) => !used.has(s.id) && s.player_id === victims[0] && s.period === p.period && !s.made && Math.abs((clockSeconds(s.clock) ?? 1e9) - secs) <= 3)
      .sort((a, b) => Math.abs(clockSeconds(a.clock) - secs) - Math.abs(clockSeconds(b.clock) - secs))[0];
    if (shot) used.add(shot.id);
    let x = null, y = null, zone = null;
    if (shot && shot.coordinate_x != null && shot.coordinate_y != null) {
      x = Math.round((shot.coordinate_x - 25) * 10); // panier en (25, 0), en pieds
      y = Math.round(shot.coordinate_y * 10);
      zone = ZONES[shot.shot_zone_basic] ?? (shot.shot_value === 3 ? 3 : Math.hypot(x, y) <= 44 ? 0 : Math.abs(x) <= 80 && y <= 138 ? 1 : 2);
    }
    const clutch = p.period >= 4 && secs <= 300 && Math.abs(p.home_score - p.away_score) <= 5 ? 1 : 0;
    out.push({ period: p.period, secs, x, y, zone, victim: victims[0], clutch });
  }
  return out.length === expected ? out : null;
}

/** Prochains matchs des Spurs, avec la salle */
export function buildSchedule(prev, games, now) {
  const next = games
    .filter((g) => [g.home_team.abbreviation, g.visitor_team.abbreviation].includes("SAS") && !isFinal(g) && !g.postponed)
    .filter((g) => !["postponed", "canceled", "abandoned"].includes(g.status_state) && g.datetime && Date.parse(g.datetime) > now - 4 * 36e5)
    .sort((a, b) => Date.parse(a.datetime) - Date.parse(b.datetime))
    .slice(0, 15)
    .map((g) => {
      const home = g.home_team.abbreviation === "SAS";
      const opponent = home ? g.visitor_team.abbreviation : g.home_team.abbreviation;
      // Une salle déjà connue l'emporte (matchs délocalisés, comme Paris).
      const known = prev.find((r) => r[1] === opponent && Math.abs(Date.parse(r[0]) - Date.parse(g.datetime)) < 864e5);
      return [new Date(g.datetime).toISOString().replace(/:\d\d\.\d+Z$/, "Z"), opponent, home ? 1 : 0, known?.[3] ?? ARENAS[home ? "SAS" : opponent]];
    });
  return next.length ? next : prev;
}

/**
 * @param {any} prev fichier actuel
 * @param {{players:any[],games:any[],stats:any[],quarters?:any[][],injuries:any[],plays?:Map<number,any[]>,shots?:Map<number,any[]>}} raw
 * @param {Date} now
 */
export function build(prev, raw, now) {
  const warnings = [];
  const D = structuredClone(prev);
  const season = D.meta.saison;
  const today = now.toLocaleDateString("en-CA", { timeZone: "America/New_York" });

  // Joueurs sous contrat
  const active = new Map();
  for (const p of raw.players) if (p.team?.abbreviation) active.set(p.id, { ...p, key: key(fullName(p)), team: p.team.abbreviation });
  const me = [...active.values()].find((p) => p.key === "victorwembanyama") ?? raw.stats.map((r) => r.player).find((p) => key(fullName(p)) === "victorwembanyama");
  if (!me) throw new Error("Wembanyama introuvable dans la réponse de l'API");

  // Matchs et lignes retenus
  const games = new Map(countedGames(raw.games, D.meta.exclusions).map((g) => [g.id, g]));
  const rows = raw.stats.filter((r) => games.has(r.game.id) && minutes(r.min) > 0);
  const by = totals(rows);
  const teamGames = {};
  for (const g of games.values()) for (const t of [g.home_team, g.visitor_team]) teamGames[t.abbreviation] = (teamGames[t.abbreviation] ?? 0) + 1;

  // Wembanyama, match par match
  const mine = rows
    .filter((r) => r.player.id === me.id)
    .map((r) => {
      const g = games.get(r.game.id);
      const home = g.home_team.abbreviation === "SAS";
      return { id: g.id, date: g.date.slice(0, 10), opponent: (home ? g.visitor_team : g.home_team).abbreviation, blk: r.blk ?? 0, min: minutes(r.min) };
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const tot = by.get(me.id);
  const before = prev.seasons.find((s) => s.annee === season);
  if (!tot) throw new Error("Aucun match de Wembanyama cette saison dans la réponse de l'API");
  if (before && (tot.gp < before.matchs || tot.blk < before.contres))
    throw new Error(`Régression : ${tot.gp} matchs et ${tot.blk} contres reçus, ${before.matchs} et ${before.contres} déjà publiés`);
  const line = {
    season: seasonName(season), annee: season, matchs: tot.gp, contres: tot.blk, pts: round(tot.pts / tot.gp, 1), reb: round(tot.reb / tot.gp, 1),
    ast: round(tot.ast / tot.gp, 1), int: round(tot.stl / tot.gp, 1), fg: round((100 * tot.fgm) / tot.fga, 1), tp: round((100 * tot.m3) / Math.max(1, tot.a3), 1),
  };
  D.seasons = [...prev.seasons.filter((s) => s.annee !== season), line];
  const oldGames = prev.games.filter((g) => g[3] !== season);
  D.games = [...oldGames, ...mine.map((g) => [g.date, g.opponent, g.blk, season])];
  D.meta.currentSeasonBPG = round(tot.blk / tot.gp, 2);
  D.meta.dernierMatch = mine.at(-1).date;
  D.meta.statsAu = [...games.values()].map((g) => g.date.slice(0, 10)).sort().at(-1);
  D.teamGames = Object.fromEntries(Object.entries(teamGames).filter(([t]) => t !== "SAS").sort());

  const pc = percentiles(by, me.id, Math.max(...Object.values(teamGames)));
  if (pc) D.percentiles[season] = pc;

  // Quart-temps : retenus seulement si leur somme est cohérente avec le total
  if (raw.quarters) {
    const q = raw.quarters.map((list) => list.filter((r) => r.player.id === me.id && games.has(r.game.id)));
    const blk = q.map((l) => sum(l.map((r) => r.blk ?? 0)));
    const min = q.map((l) => round(sum(l.map((r) => minutes(r.min))), 1));
    if (sum(blk) <= tot.blk && sum(blk) >= tot.blk * 0.93 && Math.abs(sum(min) - tot.min) < tot.min * 0.08) {
      D.quarters2026 = blk;
      D.minutesByQuarter[season] = min;
    } else warnings.push(`Quart-temps ignorés : ${sum(blk)} contres pour ${tot.blk} au total`);
  }

  // Détail de chaque contre : tout ou rien
  const oldBlocks = prev.blocks.filter((b) => prev.games[b[0]][3] !== season);
  const names = new Map(rows.map((r) => [r.player.id, r.player]));
  // Le détail déjà importé reste valable : on le rattache aux nouveaux index de matchs.
  const at = new Map(D.games.map((g, i) => [`${g[0]} ${g[1]}`, i]));
  D.blocks = [
    ...oldBlocks,
    ...prev.blocks
      .filter((b) => prev.games[b[0]][3] === season)
      .map((b) => [at.get(`${prev.games[b[0]][0]} ${prev.games[b[0]][1]}`), ...b.slice(1)]),
  ];
  if (raw.plays) {
    const detail = [];
    const failed = [];
    mine.forEach((g, i) => {
      if (!g.blk) return;
      const opponents = new Set(rows.filter((r) => r.game.id === g.id && r.team.abbreviation !== "SAS").map((r) => r.player.id));
      const list = gameBlocks({ plays: raw.plays.get(g.id) ?? [], shots: raw.shots?.get(g.id) ?? [], meId: me.id, opponents, expected: g.blk });
      if (list) detail.push(...list.map((b) => ({ ...b, game: oldGames.length + i })));
      else failed.push(`${g.date} ${g.opponent}`);
    });
    if (failed.length) warnings.push(`Détail des contres conservé tel quel, play-by-play inexploitable : ${failed.join(", ")}`);
    else {
      const index = new Map(D.victims.map((v, i) => [key(v.nom), i]));
      const rowsNew = detail.map((b) => {
        const p = names.get(b.victim), k = key(fullName(p));
        if (!index.has(k)) {
          const known = prev.untouchables.find((u) => key(u.nom) === k);
          index.set(k, D.victims.length);
          D.victims.push({ id: D.victims.length, nom: known?.nom ?? fullName(p), poste: POS3[known?.poste ?? POS5[p.position]] ?? "F", equipe: known?.equipe ?? active.get(b.victim)?.team, conf: null, total: 0, c2026: 0 });
        }
        return [b.game, b.period, b.secs, b.x, b.y, b.zone, index.get(k), b.clutch];
      });
      D.blocks = [...oldBlocks, ...rowsNew];
      D.quarters2026 = [0, 0, 0, 0]; // désormais comptés dans blocks
      for (const v of D.victims) { v.c2026 = 0; v.total = 0; }
      for (const b of D.blocks) D.victims[b[6]].total++;
      // Un joueur sans contre après rapprochement garde sa place : les index de blocks en dépendent.
      D.meta.victimesAu = D.meta.dernierMatch;
    }
  }
  if (D.blocks.some((b) => D.games[b[0]][3] === season)) D.quarters2026 = [0, 0, 0, 0];

  // Équipes actuelles
  const teamOf = new Map([...active.values()].map((p) => [p.key, p.team]));
  for (const v of D.victims) {
    const t = teamOf.get(key(v.nom));
    if (t) Object.assign(v, { equipe: t, conf: EAST.has(t) ? "Est" : "Ouest" });
    else if (!v.conf) v.conf = EAST.has(v.equipe) ? "Est" : "Ouest";
  }

  // Rencontres de la saison : joueurs alignés dans les mêmes matchs que lui
  const met = new Map();
  const myGames = new Map(mine.map((g) => [g.id, g]));
  for (const r of rows) {
    const g = myGames.get(r.game.id);
    if (!g || r.team.abbreviation === "SAS") continue;
    const k = key(fullName(r.player)), m = met.get(k) ?? { games: 0, near: 0, far: 0, id: r.player.id, overlap: 0 };
    m.games++; m.overlap += (minutes(r.min) * g.min) / 48;
    met.set(k, m);
  }

  // Jamais contrés
  const blocked = new Set(D.victims.filter((v) => v.total > 0).map((v) => key(v.nom)));
  D.untouchables = prev.untouchables.filter((u) => !blocked.has(key(u.nom)));
  const listed = new Set(D.untouchables.map((u) => key(u.nom)));
  for (const p of active.values())
    if (p.team !== "SAS" && !blocked.has(p.key) && !listed.has(p.key)) {
      D.untouchables.push({ nom: fullName(p), poste: POS5[p.position] ?? "SF", equipe: p.team, statut: "J", matchs: 0, minutes: 0, tirs: 0, raquette: 0 });
      listed.add(p.key);
    }
  for (const u of D.untouchables) {
    const k = key(u.nom);
    u.equipe = teamOf.get(k) ?? null;
    if (u.statut === "S") continue;
    const n = met.get(k)?.games ?? 0;
    u.statut = n ? "A" : "J";
    if (n) u.m26 = n; else delete u.m26;
  }

  // Blessures
  const hurt = new Map();
  for (const r of raw.injuries) {
    const i = injury(r, today);
    if (i) hurt.set(r.player.id, i);
  }
  const my = hurt.get(me.id);
  D.wembanyama = { minutes: round(tot.min / tot.gp, 1), ...(my ? { statut: my[0], retour: my[1], motif: my[2] } : { statut: null, retour: null, motif: null }) };
  D.meta.releveBlessures = today;

  // Profils des 29 adversaires
  const M = D.model;
  const known = new Map([...D.victims, ...D.untouchables].map((x) => [key(x.nom), x.nom]));
  const pos5 = new Map([...prev.untouchables.map((u) => [key(u.nom), u.poste]), ...prev.leagueProfiles.map((p) => [key(p.name), p.pos])]);
  const victimTotal = new Map(D.victims.map((v) => [key(v.nom), v.total]));
  updateRivals(D, rows, games, me.id, season);
  const complete = D.meta.victimesAu === D.meta.dernierMatch && D.victims.every((v) => !v.c2026);
  const thisSeason = new Map();
  if (complete) for (const b of D.blocks) if (D.games[b[0]][3] === season) { const k = key(D.victims[b[6]].nom); thisSeason.set(k, (thisSeason.get(k) ?? 0) + 1); }

  const ids = new Set();
  D.leagueProfiles = [...active.values()]
    .filter((p) => p.team !== "SAS")
    .map((p) => {
      const t = by.get(p.id), [hg = 0, hm = 0, exp = 0, got = 0, share] = D.history[p.key] ?? [];
      const pos = pos5.get(p.key) ?? POS5[p.position] ?? "SF";
      const part = share ?? M.partProcheParPoste[pos] ?? 0.75;
      const two = t ? t.fga - t.a3 : 0;
      const near = t ? (two * part * 36) / t.min : 0;
      const far = t ? ((t.a3 + two * (1 - part)) * 36) / t.min : 0;
      // Contres attendus cette saison, d'après les minutes jouées dans les mêmes matchs
      const e = complete ? ((met.get(p.key)?.overlap ?? 0) * (near * M.tauxProche + far * M.tauxLoin)) / 36 : 0;
      const factor = (got + (thisSeason.get(p.key) ?? 0) + 4) / (exp + e + 4);
      let id = slug(fullName(p));
      if (ids.has(id)) id += `-${p.id}`;
      ids.add(id);
      const x = {
        id, team: p.team, name: known.get(p.key) ?? fullName(p), pos, starter: false,
        projectedMinutes: t ? round(t.min / t.gp, 1) : 0, gamesPlayed: t?.gp ?? 0,
        paintFGA_per36: round(near, 2), otherFGA_per36: round(far, 2),
        blockVulnerabilityRate: round(M.tauxProche * factor, 4), h2hBlocks: victimTotal.get(p.key) ?? 0,
        h2hFactor: round(factor, 3), h2hGames: hg, h2hMinutes: hm,
      };
      if (hurt.has(p.id)) x.blessure = hurt.get(p.id);
      if (share == null) x.partEstimee = true;
      return x;
    })
    .sort((a, b) => a.team.localeCompare(b.team) || b.projectedMinutes - a.projectedMinutes || a.name.localeCompare(b.name));
  for (const team of new Set(D.leagueProfiles.map((p) => p.team)))
    D.leagueProfiles.filter((p) => p.team === team && p.projectedMinutes && !(p.blessure?.[0] === "O" && p.blessure[1] > today)).slice(0, 5).forEach((p) => (p.starter = true));

  D.schedule = buildSchedule(prev.schedule, raw.games, now.getTime());
  D.affrontes = D.untouchables.filter((u) => u.statut !== "J").length + blocked.size;
  derive(D, prev);
  D.meta.source = "balldontlie";
  D.meta.maj = today;
  D.updatedAt = now.toISOString().replace(/\.\d+Z$/, "Z");
  return { data: D, warnings };
}

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const clipKey = (c) => `${c.date}|${c.quarter}|${c.clock}|${key(c.victimName)}`;

const usDate = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

/** Date, victime et vidéo des contres n° 1, 100, 250, 500 et 700 */
function milestones(D) {
  const out = [];
  let before = 0;
  D.games.forEach((g, gi) => {
    for (const n of [1, 100, 250, 500, 700]) {
      if (n <= before || n > before + g[2]) continue;
      const order = D.blocks.flatMap((b, k) => (b[0] === gi ? [k] : [])).sort((a, b) => D.blocks[a][1] - D.blocks[b][1] || D.blocks[b][2] - D.blocks[a][2]);
      const k = order[n - before - 1] ?? null, c = D.clips[k];
      out.push({ n, date: g[0], opponent: g[1], victimName: c?.victimName ?? null, clip: k, youtubeId: c?.youtubeId ?? mainVideo(D, g[0]) ?? null, startTime: c?.startTime ?? null });
    }
    before += g[2];
  });
  return out;
}

/** Clips (même ordre que blocks), contres à 3 points et plus gros matchs. Les identifiants et vidéos déjà trouvés sont conservés. */
export function derive(D, prev) {
  const old = new Map((prev.clips ?? []).map((c) => [clipKey(c), c]));
  D.clips = D.blocks.map((b) => {
    const g = D.games[b[0]];
    const clip = {
      gameId: null, eventId: null, date: g[0], opponent: g[1], season: seasonName(g[3]), quarter: b[1], clock: clock(b[2]), victimName: D.victims[b[6]].nom,
      shotType: b[5] === 3 ? "3PT" : "2PT", x: b[3], y: b[4], youtubeId: mainVideo(D, g[0]) ?? null, startTime: null,
    };
    const known = old.get(clipKey(clip));
    if (known) for (const k of ["gameId", "eventId", "youtubeId", "startTime"]) if (known[k] != null) clip[k] = known[k];
    // Position estimée : la mention tombe dès que la NBA fournit la vraie.
    if (known?.estimated && known.x === clip.x && known.y === clip.y) clip.estimated = known.estimated;
    clip.fallbackSearchUrl = `https://www.youtube.com/results?${new URLSearchParams({ search_query: `Victor Wembanyama block ${clip.victimName} ${usDate(clip.date)}` })}`;
    clip.nbaPlayByPlayUrl = clip.gameId ? `https://www.nba.com/game/${clip.gameId}/play-by-play` : null;
    return clip;
  });
  const parSaison = {};
  for (const b of D.blocks) {
    const s = D.games[b[0]][3];
    parSaison[s] = (parSaison[s] ?? 0) + (b[5] === 3 ? 1 : 0);
  }
  D.threePointBlocks = { total: sum(Object.values(parSaison)), parSaison, jusquAu: D.blocks.map((b) => D.games[b[0]][0]).sort().at(-1) };
  D.careerHighGames = D.games
    .map((g, i) => ({ g, i }))
    .sort((a, b) => b.g[2] - a.g[2] || a.g[0].localeCompare(b.g[0]))
    .slice(0, 5)
    .map(({ g, i }) => ({ date: g[0], opponent: g[1], blocks: g[2], season: g[3], clips: D.blocks.flatMap((b, k) => (b[0] === i ? [k] : [])) }));
  D.milestones = milestones(D);
}

/** Face-à-face de la saison en cours contre les rivaux suivis */
function updateRivals(D, rows, games, meId, season) {
  const mine = new Map(rows.filter((r) => r.player.id === meId).map((r) => [r.game.id, r]));
  for (const rival of D.rivals ?? []) {
    const common = rows.filter((r) => key(fullName(r.player)) === key(rival.nom) && r.team.abbreviation !== "SAS" && mine.has(r.game.id));
    const line = (list) => ["pts", "reb", "blk"].map((k) => sum(list.map((r) => r[k] ?? 0)));
    rival.saison = common.length
      ? {
          annee: season, matchs: common.length,
          victoires: common.filter((r) => {
            const g = games.get(r.game.id), d = g.home_team_score - g.visitor_team_score;
            return g.home_team.abbreviation === "SAS" ? d > 0 : d < 0;
          }).length,
          wemby: line(common.map((r) => mine.get(r.game.id))), rival: line(common),
        }
      : null;
  }
}

/** Contrôles avant publication. Renvoie la liste des anomalies. */
export function check(D) {
  const bad = [];
  const ok = (c, m) => c || bad.push(m);
  ok(!Number.isNaN(Date.parse(D.updatedAt)), "updatedAt invalide");
  for (const s of D.seasons) {
    const g = D.games.filter((x) => x[3] === s.annee);
    ok(s.season === seasonName(s.annee), `${s.annee} : season doit valoir "${seasonName(s.annee)}"`);
    ok(["pts", "reb", "ast", "int", "fg", "tp"].every((k) => Number.isFinite(s[k])), `${s.annee} : une moyenne manque`);
    ok(g.length === s.matchs, `${s.annee} : ${g.length} matchs listés pour ${s.matchs}`);
    ok(sum(g.map((x) => x[2])) === s.contres, `${s.annee} : les contres par match ne donnent pas ${s.contres}`);
    const d = D.blocks.filter((b) => D.games[b[0]]?.[3] === s.annee);
    ok(!d.length || s.annee === D.meta.saison || d.length === s.contres, `${s.annee} : détail incomplet`);
  }
  ok(D.blocks.every((b) => D.games[b[0]] && D.victims[b[6]]), "un contre pointe vers un match ou un joueur absent");
  ok(D.victims.every((v, i) => v.id === i), "identifiants de victims décalés");
  const seen = new Map();
  for (const b of D.blocks) seen.set(b[6], (seen.get(b[6]) ?? 0) + 1);
  ok(D.victims.every((v) => v.total === (seen.get(v.id) ?? 0) + v.c2026), "totaux de victims incohérents");
  ok(D.seasons.at(-1).annee === D.meta.saison, "la saison en cours manque dans seasons");
  ok(D.clips.length === D.blocks.length, `${D.clips.length} clips pour ${D.blocks.length} contres`);
  ok(D.clips.every((c, i) => { const b = D.blocks[i]; return b && c.date === D.games[b[0]][0] && c.season === seasonName(D.games[b[0]][3]) && c.quarter === b[1] && c.clock === clock(b[2]) && c.victimName === D.victims[b[6]].nom; }), "clips et contres décalés");
  // Demi-terrain dessiné : 50 pieds sur 35, panier en (0, 0). Un tir à 3 points estimé reste derrière la ligne.
  ok(D.clips.every((c) => !c.estimated || (["angle", "place"].includes(c.estimated) && Math.abs(c.x) <= 250 && c.y >= -52 && c.y <= 298 && (c.shotType === "3PT") === (Math.abs(c.x) >= 220 || Math.hypot(c.x, c.y) >= 237.5))), "position estimée hors du terrain ou du mauvais côté de la ligne");
  ok(D.clips.every((c) => c.youtubeId == null || /^[\w-]{11}$/.test(c.youtubeId)), "identifiant YouTube inattendu");
  ok(D.clips.every((c) => c.startTime == null || (c.youtubeId && Number.isInteger(c.startTime) && c.startTime >= 0)), "départ de vidéo invalide");
  ok(D.clips.every((c) => c.fallbackSearchUrl.startsWith("https://www.youtube.com/results?") && (!c.nbaPlayByPlayUrl || c.nbaPlayByPlayUrl.startsWith("https://www.nba.com/game/"))), "lien de secours inattendu");
  ok(Object.values(D.videos ?? {}).every((v) => (v.videoSources ?? []).every((s) => ["us_global", "europe", "fr", "es", "br", "jp", "asia"].includes(s.source) && /^[\w-]{11}$/.test(s.youtubeId) && Object.values(s.starts ?? {}).every((t) => Number.isInteger(t) && t >= 0))), "source vidéo inattendue");
  ok(D.milestones.every((m) => m.clip == null || D.clips[m.clip].victimName === m.victimName), "paliers et clips décalés");
  ok(D.blockRace.length === 4 && D.blockRace.every((l) => (l.parMatch ? l.parMatch.length >= 250 : l.jalons.at(-1)[0] >= 250)), "courbe historique incomplète");
  ok(D.threePointBlocks.total === D.clips.filter((c) => c.shotType === "3PT").length, "compteur de contres à 3 points incohérent");
  const v = new Set(D.victims.filter((x) => x.total).map((x) => key(x.nom)));
  ok(!D.untouchables.some((u) => v.has(key(u.nom))), "un joueur est à la fois contré et jamais contré");
  const teams = Map.groupBy(D.leagueProfiles, (p) => p.team);
  ok(teams.size === 29, `${teams.size} adversaires au lieu de 29`);
  for (const [t, l] of teams) ok(l.length >= 10, `${t} : ${l.length} joueurs seulement`);
  ok(D.leagueProfiles.every((p) => [p.projectedMinutes, p.paintFGA_per36, p.otherFGA_per36, p.blockVulnerabilityRate].every((n) => Number.isFinite(n) && n >= 0)), "valeur numérique invalide dans leagueProfiles");
  ok(new Set(D.leagueProfiles.map((p) => p.id)).size === D.leagueProfiles.length, "identifiants en double dans leagueProfiles");
  ok(D.schedule.length > 0, "calendrier vide");
  return bad;
}

const LINES = new Set(["schedule", "seasons", "victims", "untouchables", "games", "blocks", "leagueProfiles", "clips", "careerHighGames", "rivals", "milestones"]);
/** Une ligne par enregistrement, pour des comparaisons lisibles dans Git */
export function stringify(D) {
  const parts = Object.entries(D).map(([k, v]) => `${JSON.stringify(k)}:${LINES.has(k) ? `[\n${v.map((x) => JSON.stringify(x)).join(",\n")}\n]` : JSON.stringify(v)}`);
  return `{\n${parts.join(",\n")}\n}\n`;
}
