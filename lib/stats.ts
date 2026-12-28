import { key, sn, sum } from "./format";
import type { Key } from "./i18n";
import type { Clip, GameRow, Milestone, ScheduleRow, Summary, WembyData } from "./types";

export type SeasonFilter = number | "all";
/** Un contre (position dans blocks et clips) ou un palier dont le détail n'est pas importé */
export type Entry = number | Milestone;

const cache = <T,>(f: (d: WembyData) => T) => {
  const m = new WeakMap<WembyData, T>();
  return (d: WembyData) => {
    if (!m.has(d)) m.set(d, f(d));
    return m.get(d) as T;
  };
};

export function streaks(games: GameRow[]) {
  let best = 0, cur = 0;
  for (const g of games) best = Math.max(best, (cur = g[2] ? cur + 1 : 0));
  return { best, cur };
}

export function summarize(d: Pick<WembyData, "games" | "threePointBlocks" | "milestones">): Summary {
  return {
    total: sum(d.games.map((g) => g[2])), games: d.games.length, record: Math.max(...d.games.map((g) => g[2])),
    streak: streaks(d.games).best, threes: d.threePointBlocks.total, milestones: d.milestones.filter((m) => [1, 100, 500, 700].includes(m.n)),
  };
}

/** Saisons dont chaque contre est détaillé */
export const detailed = cache((d) => [...new Set(d.blocks.map((b) => d.games[b[0]][3]))]);
/** Première et dernière saison détaillées, pour le message common.span */
export const span = cache((d) => { const y = detailed(d); return { a: sn(y[0]), b: sn(y.at(-1) ?? y[0]) }; });
export const gamesOf = (d: WembyData, s: SeasonFilter) => (s === "all" ? d.games : d.games.filter((g) => g[3] === s));
export const blocksOf = (d: WembyData, s: SeasonFilter) => d.blocks.map((_, i) => i).filter((i) => s === "all" || d.games[d.blocks[i][0]][3] === s);

export interface VictimRow { id: number; bySeason: Record<number, number>; games: Record<number, number>; zones: number[] }
export const victimRows = cache((d) => {
  const rows: VictimRow[] = d.victims.map((v) => ({ id: v.id, bySeason: { ...Object.fromEntries(d.seasons.map((s) => [s.annee, 0])), [d.meta.saison]: v.c2026 }, games: {}, zones: [0, 0, 0, 0] }));
  for (const b of d.blocks) {
    const r = rows[b[6]], y = d.games[b[0]][3];
    r.bySeason[y] = (r.bySeason[y] ?? 0) + 1;
    r.games[b[0]] = (r.games[b[0]] ?? 0) + 1;
    if (b[5] != null) r.zones[b[5]]++;
  }
  return rows;
});

export function ranking(d: WembyData, s: SeasonFilter) {
  const rows = victimRows(d).map((r) => {
    const v = d.victims[r.id];
    return { v, r, n: s === "all" ? v.total : r.bySeason[s] ?? 0, rank: 0 };
  }).filter((x) => x.n).sort((a, b) => b.n - a.n || a.v.nom.localeCompare(b.v.nom, "fr"));
  rows.forEach((x, i) => (x.rank = i && rows[i - 1].n === x.n ? rows[i - 1].rank : i + 1));
  return rows;
}

export const clipsOf = (d: WembyData, victim: number, s: SeasonFilter = "all") => blocksOf(d, s).filter((i) => d.blocks[i][6] === victim).reverse();

export function quarters(d: WembyData, s: SeasonFilter) {
  const q = [0, 0, 0, 0];
  for (const i of blocksOf(d, s)) { const p = d.blocks[i][1]; if (p < 5) q[p - 1]++; }
  if (s === "all" || s === d.meta.saison) d.quarters2026.forEach((n, i) => (q[i] += n));
  return q;
}

export function duels(d: WembyData) {
  return d.rivals.map((r) => {
    const { base: b, saison: s } = r, n = b.matchs + (s?.matchs ?? 0), v = d.victims.find((x) => key(x.nom) === key(r.nom));
    return {
      nom: r.nom, games: n, wins: b.victoires + (s?.victoires ?? 0), given: v?.total ?? 0, taken: (b.contresSubis ?? 0) + (s?.contresSubis ?? 0),
      id: v?.id, clips: v ? clipsOf(d, v.id) : [], avg: [0, 1, 2].map((k) => [(b.wemby[k] + (s?.wemby[k] ?? 0)) / n, (b.rival[k] + (s?.rival[k] ?? 0)) / n]),
    };
  });
}
export const duelsUntil = (d: WembyData) => Math.max(...d.rivals.map((r) => (r.saison ? d.meta.saison : r.base.jusquA)));

export interface RaceSeries { nom: string; v: number[]; exact: boolean; points: [number, number][] }
export const race = cache((d): RaceSeries[] => {
  const cum = (a: number[]) => a.reduce((l, x) => (l.push(l[l.length - 1] + x), l), [0]).slice(0, 251);
  return [{ nom: "Victor Wembanyama", v: cum(d.games.map((g) => g[2])), exact: true, points: [] }, ...d.blockRace.map((l) => {
    if (l.parMatch) return { nom: l.nom, v: cum(l.parMatch), exact: true, points: [] };
    const J = l.jalons ?? [];
    const v = Array.from({ length: 251 }, (_, n) => {
      const k = J.findIndex((p) => p[0] >= n), b = J[k], a = J[k - 1] ?? b;
      return a[0] === b[0] ? b[1] : a[1] + ((b[1] - a[1]) * (n - a[0])) / (b[0] - a[0]);
    });
    return { nom: l.nom, v, exact: false, points: J.filter((p) => p[0] && p[0] <= 250) };
  })];
});

/** Fiche à afficher pour une entrée du tiroir */
export function clipAt(d: WembyData, e: Entry): Partial<Clip> & { date: string; opponent: string; n?: number } {
  if (typeof e === "number") return d.clips[e];
  const us = new Date(`${e.date}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  return { n: e.n, date: e.date, opponent: e.opponent, youtubeId: e.youtubeId, startTime: e.startTime, fallbackSearchUrl: `https://www.youtube.com/results?${new URLSearchParams({ search_query: `San Antonio Spurs vs ${d.teams[e.opponent]} Full Game Highlights ${us}` })}` };
}
export const clipLabel = (c: { youtubeId?: string | null; startTime?: number | null }) => (!c.youtubeId ? "clip.card" : c.startTime != null ? "clip.clip" : "clip.recap") as Key;
export const tone = (d: WembyData, i: number) => (d.blocks[i][5] === 3 ? "#EF426F" : d.blocks[i][5] === 2 ? "#C4CED4" : "#00B2A9");

/* Prochain match et statuts médicaux */
export const GAME_MS = 2.6 * 36e5;
export const upcoming = (schedule: ScheduleRow[], api: ScheduleRow | null, now = Date.now()) => {
  const l = schedule.filter((g) => Date.parse(g[0]) + GAME_MS > now);
  return api ? [api, ...l.filter((g) => Date.parse(g[0]) > Date.parse(api[0]) + 6 * 36e5)] : l;
};
export type Health = "ok" | "q" | "out";
const usDay = (iso: string) => new Date(Date.parse(iso) - 6 * 36e5).toISOString().slice(0, 10);
const plus = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
export function health(b: [string, string, ...unknown[]] | undefined, kickoff: string): Health {
  if (!b?.[0]) return "ok";
  const d = usDay(kickoff);
  return b[0] === "O" ? (d < b[1] ? "out" : d < plus(b[1], 4) ? "q" : "ok") : d <= plus(b[1], 2) ? "q" : "ok";
}
