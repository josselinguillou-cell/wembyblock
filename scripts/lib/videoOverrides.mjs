// public/data/video_overrides.json : vidéo de chaque match et départ de chaque contre, par région.
/** Seule clé qui n'est pas un match : date du dernier test de publication */
export const TESTED = "lastTestedAt";
export const REGIONS = ["fr", "en", "es", "pt", "zh", "ja"];
const FOUND = { fr: "fr", en: "us_global", es: "es", pt: "br", zh: "asia", ja: "jp" };
const perRegion = (f) => Object.fromEntries(REGIONS.map((r) => [r, f(r) ?? null]));

const timed = (b) => b.defaultStartTime != null || Object.values(b.startTimes ?? {}).some((t) => t != null);

/** Identifiant NBA du contre ; à défaut, son instant dans le match. Même règle dans lib/videoSources.ts et update_wemby_data.py. */
const moment = (c) => `q${c.quarter}-${c.clock}`;
const idOf = (c) => (c.eventId != null ? `${c.gameId}-${c.eventId}` : moment(c));

/** Match pré-rempli avant l'import de ses statistiques : aucun contre, et plus récent que le dernier match importé. */
const pending = (key, game, data) => !game.blocks?.length && key.slice(0, 10) > (data.meta?.dernierMatch ?? "9999");
/** Match pré-rempli que Wembanyama n'a finalement pas joué */
const skipped = (key, game, data) => !!data.meta && !game.blocks?.length && !pending(key, game, data) && !data.games.some((g) => `${g[0]}-${g[1]}` === key);

/** Ajoute les matchs et les contres manquants, et remplit les cases vides avec ce que le robot a trouvé. Une valeur déjà saisie n'est jamais changée. */
export function syncOverrides(data, old = {}) {
  const clips = Map.groupBy(data.clips, (c) => `${c.date}-${c.opponent}`), out = {};
  for (const [date, opponent, blocked] of data.games) {
    const key = `${date}-${opponent}`, before = old[key];
    if (!blocked && !before) continue;
    const found = data.videos?.[date]?.videoSources ?? [], robot = (r) => found.find((s) => s.source === FOUND[r]);
    const list = [...(clips.get(key) ?? [])].sort((a, b) => a.quarter - b.quarter || b.clock.padStart(5, "0").localeCompare(a.clock.padStart(5, "0")));
    const sources = perRegion((r) => before?.sources?.[r] ?? robot(r)?.youtubeId ?? (r === "en" ? list.find((c) => c.youtubeId)?.youtubeId : null));
    // Palier dont le contre n'est pas encore détaillé : une ligne provisoire, dont le calage passe ensuite au vrai contre.
    const paliers = (data.milestones ?? []).filter((m) => m.date === date && m.opponent === opponent), provisional = (m) => `palier-${m.n}`;
    const blocks = list.map((c) => {
      const id = idOf(c), palier = paliers.find((m) => m.clip != null && data.clips[m.clip] === c);
      const was = before?.blocks?.find((b) => (b.id === id || b.id === moment(c)) && timed(b)) ?? (palier && before?.blocks?.find((b) => b.id === provisional(palier)));
      // Un départ trouvé par le robot ne vaut que pour la vidéo où il a été repéré.
      const start = (r) => (r === "en" && c.startTime != null && c.youtubeId === sources.en ? c.startTime : robot(r)?.youtubeId === sources[r] ? robot(r)?.starts?.[id] : null);
      return { id, quarter: c.quarter, clock: c.clock, victimName: c.victimName, defaultStartTime: was?.defaultStartTime ?? null, startTimes: perRegion((r) => was?.startTimes?.[r] ?? start(r)) };
    });
    for (const m of paliers) if (m.clip == null) blocks.push(before?.blocks?.find((b) => b.id === provisional(m)) ?? { id: provisional(m), quarter: null, clock: null, victimName: null, defaultStartTime: null, startTimes: perRegion(() => null) });
    // Un contre calé à la main dont l'identifiant a disparu reste dans le fichier.
    const known = new Set([...blocks.map((b) => b.id), ...list.map(moment), ...paliers.map(provisional)]);
    out[key] = { sources, blocks: [...blocks, ...(before?.blocks ?? []).filter((b) => timed(b) && !known.has(b.id))] };
  }
  for (const key of Object.keys(old)) if (key === TESTED || !skipped(key, old[key], data)) out[key] ??= old[key];
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? 1 : -1)));
}

/** Reporte la saisie de /admin-videos (sources et times de chaque match) sans toucher au reste. Un match ou un contre inconnu est ignoré. */
export function applyEdits(overrides, edits) {
  const out = { ...overrides };
  for (const [key, edit] of Object.entries(edits)) {
    if (key === TESTED || !Object.hasOwn(out, key)) continue;
    const blocks = out[key].blocks.map((b) => {
      const t = Object.hasOwn(edit.times ?? {}, b.id) ? edit.times[b.id] : null;
      return t ? { ...b, defaultStartTime: t.default ?? null, startTimes: perRegion((r) => t[r]) } : b;
    });
    out[key] = { ...out[key], sources: perRegion((r) => edit.sources?.[r]), blocks };
  }
  return out;
}

export function checkOverrides(o, data) {
  const problems = [], ok = (test, text) => { if (!test) problems.push(`video_overrides.json : ${text}`); };
  const games = new Set(data.games.map((g) => `${g[0]}-${g[1]}`)), same = (x) => x && Object.keys(x).length === REGIONS.length && REGIONS.every((r) => r in x), second = (t) => t === null || (Number.isInteger(t) && t >= 0);
  for (const [key, game] of Object.entries(o)) {
    if (key === TESTED) { ok(typeof game === "string", `${TESTED} doit être une date`); continue; }
    ok(games.has(key) || pending(key, game, data), `${key} n'est pas un match joué par Wembanyama`);
    ok(same(game.sources), `${key} : sources doit contenir ${REGIONS.join(", ")}`);
    for (const [r, v] of Object.entries(game.sources ?? {})) ok(v === null || /^[\w-]{11}$/.test(v) || (r === "zh" && /^BV[0-9A-Za-z]{10}$/.test(v)), `${key} : l'identifiant « ${v} » (${r}) n'est pas reconnu : 11 caractères pour YouTube, BV et 10 caractères pour Bilibili (zh seulement)`);
    ok(Array.isArray(game.blocks), `${key} : blocks manque`);
    for (const b of game.blocks ?? []) {
      ok(same(b.startTimes), `${key}, ${b.id} : startTimes doit contenir ${REGIONS.join(", ")}`);
      ok([b.defaultStartTime, ...Object.values(b.startTimes ?? {})].every(second), `${key}, ${b.id} : un départ est un nombre entier de secondes, ou null`);
    }
    ok(new Set(game.blocks?.map((b) => b.id)).size === (game.blocks?.length ?? 0), `${key} : deux contres ont le même id`);
  }
  return problems;
}

/** Une ligne pour les sources et une par contre, pour une saisie facile */
export function stringifyOverrides(o) {
  const line = (x) => (x && typeof x === "object" ? `{ ${Object.entries(x).map(([k, v]) => `${JSON.stringify(k)}: ${line(v)}`).join(", ")} }` : JSON.stringify(x));
  const games = Object.entries(o).map(([key, g]) => typeof g === "string" ? `  ${JSON.stringify(key)}: ${JSON.stringify(g)}` : `  ${JSON.stringify(key)}: {\n    "sources": ${line(g.sources)},\n    "blocks": [${g.blocks.length ? `\n${g.blocks.map((b) => `      ${line(b)}`).join(",\n")}\n    ` : ""}]\n  }`);
  return `{\n${games.join(",\n")}\n}\n`;
}

/** Matchs des Spurs terminés depuis moins de `days` jours : ceux déjà importés, et ceux du calendrier que les statistiques n'ont pas encore. */
export function recentGames(data, overrides, now, days) {
  const usDay = (t) => new Date(t).toLocaleDateString("en-CA", { timeZone: "America/New_York" }), from = usDay(now.getTime() - days * 864e5);
  const played = (data.schedule ?? []).filter((g) => Date.parse(g[0]) + 2.5 * 36e5 < now.getTime()).map((g) => `${usDay(g[0])}-${g[1]}`);
  const excluded = new Set((data.meta?.exclusions ?? []).map((x) => `${x.date}-${x.equipes.find((t) => t !== "SAS")}`));
  // Un match importé où Wembanyama n'a rien contré n'a pas de fiche : il n'est pas ajouté.
  const imported = new Set(data.games.map((g) => `${g[0]}-${g[1]}`)), last = data.meta?.dernierMatch ?? "";
  const ids = new Set([...Object.keys(overrides).filter((k) => k !== TESTED), ...played.filter((k) => !imported.has(k) && k.slice(0, 10) > last)]);
  return [...ids].filter((k) => k.slice(0, 10) >= from && !excluded.has(k)).sort().reverse().map((id) => ({ id, date: id.slice(0, 10), opponent: id.slice(11) }));
}

/** Reporte les vidéos trouvées dans les cases vides. Une valeur déjà saisie n'est jamais changée. */
export function fillGame(game, found) {
  const sources = perRegion((r) => game.sources[r] ?? found[r]?.id);
  const blocks = game.blocks.map((b) => ({ ...b, startTimes: perRegion((r) => b.startTimes[r] ?? (found[r]?.id === sources[r] ? found[r]?.starts?.[b.id] : null)) }));
  return { ...game, sources, blocks };
}
