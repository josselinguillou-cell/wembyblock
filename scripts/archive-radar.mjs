// Garde la prévision du Radar pour les deux prochains matchs, avant le coup d'envoi : elle est ensuite comparée aux contres réels, en bas du Radar.
// Une prévision n'est jamais recalculée après le début du match. Appelé par update-data.mjs à chaque mise à jour.
import { readFile, writeFile } from "node:fs/promises";
import { forecast, START_MINUTES, usDate } from "../lib/forecast.ts";

const FILE = new URL("../public/data/radar_forecasts.json", import.meta.url);

export function addForecasts(kept, data, now) {
  const out = { ...kept };
  for (const g of data.schedule.filter((x) => Date.parse(x[0]) > now.getTime()).slice(0, 2)) {
    const players = forecast(data, g).map((p) => [p.name, p.pct, Math.round(p.expected * 1000) / 1000]), date = usDate(g[0]), old = out[date];
    if (!players.length || (old?.opponent === g[1] && JSON.stringify(old.players) === JSON.stringify(players))) continue;
    out[date] = { opponent: g[1], home: g[2], at: now.toISOString(), minutes: START_MINUTES, players };
  }
  return out;
}

export async function archiveForecasts(data, now, file = FILE) {
  const kept = JSON.parse(await readFile(file, "utf8").catch(() => "{}")), next = addForecasts(kept, data, now);
  await writeFile(file, `{\n${Object.entries(next).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`);
}
