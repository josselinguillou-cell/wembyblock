// public/data/video_overrides.json : vidéo de chaque match et départ de chaque contre, par région.
export const REGIONS = ["fr", "en", "es", "pt", "zh", "ja"];
const FOUND = { fr: "fr", en: "us_global", es: "es", pt: "br", zh: "asia", ja: "jp" };
const perRegion = (f) => Object.fromEntries(REGIONS.map((r) => [r, f(r) ?? null]));

/** Ajoute les matchs et les contres manquants, et remplit les cases vides avec ce que le robot a trouvé. Une valeur déjà saisie n'est jamais changée. */
export function syncOverrides(data, old = {}) {
  const clips = Map.groupBy(data.clips, (c) => `${c.date}-${c.opponent}`), out = {};
  for (const [date, opponent, blocked] of data.games) {
    const key = `${date}-${opponent}`, before = old[key];
    if (!blocked && !before) continue;
    const found = data.videos?.[date]?.videoSources ?? [], robot = (r) => found.find((s) => s.source === FOUND[r]);
    const list = [...(clips.get(key) ?? [])].sort((a, b) => a.quarter - b.quarter || b.clock.padStart(5, "0").localeCompare(a.clock.padStart(5, "0")));
    const sources = perRegion((r) => before?.sources?.[r] ?? robot(r)?.youtubeId ?? (r === "en" ? list.find((c) => c.youtubeId)?.youtubeId : null));
    const blocks = list.map((c) => {
      const id = `${c.gameId}-${c.eventId}`, was = before?.blocks?.find((b) => b.id === id);
      // Un départ trouvé par le robot ne vaut que pour la vidéo où il a été repéré.
      const start = (r) => (r === "en" && c.startTime != null && c.youtubeId === sources.en ? c.startTime : robot(r)?.youtubeId === sources[r] ? robot(r)?.starts?.[id] : null);
      return { id, quarter: c.quarter, clock: c.clock, victimName: c.victimName, defaultStartTime: was?.defaultStartTime ?? null, startTimes: perRegion((r) => was?.startTimes?.[r] ?? start(r)) };
    });
    // Un contre calé à la main dont l'identifiant a disparu reste dans le fichier.
    const timed = (b) => b.defaultStartTime != null || Object.values(b.startTimes ?? {}).some((t) => t != null);
    out[key] = { sources, blocks: [...blocks, ...(before?.blocks ?? []).filter((b) => timed(b) && !blocks.some((x) => x.id === b.id))] };
  }
  for (const key of Object.keys(old)) out[key] ??= old[key];
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? 1 : -1)));
}

export function checkOverrides(o, data) {
  const problems = [], ok = (test, text) => { if (!test) problems.push(`video_overrides.json : ${text}`); };
  const games = new Set(data.games.map((g) => `${g[0]}-${g[1]}`)), same = (x) => x && Object.keys(x).length === REGIONS.length && REGIONS.every((r) => r in x), second = (t) => t === null || (Number.isInteger(t) && t >= 0);
  for (const [key, game] of Object.entries(o)) {
    ok(games.has(key), `${key} n'est pas un match joué par Wembanyama`);
    ok(same(game.sources), `${key} : sources doit contenir ${REGIONS.join(", ")}`);
    for (const [r, v] of Object.entries(game.sources ?? {})) ok(v === null || /^[\w-]{11}$/.test(v), `${key} : l'identifiant YouTube « ${v} » (${r}) doit avoir 11 caractères`);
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
  const games = Object.entries(o).map(([key, g]) => `  ${JSON.stringify(key)}: {\n    "sources": ${line(g.sources)},\n    "blocks": [${g.blocks.length ? `\n${g.blocks.map((b) => `      ${line(b)}`).join(",\n")}\n    ` : ""}]\n  }`);
  return `{\n${games.join(",\n")}\n}\n`;
}
