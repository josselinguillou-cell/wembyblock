import { SEARCHES } from "../scripts/lib/videoSearch.mjs";
import { type BlockOverride, isBilibili, type Region, REGIONS, type VideoOverrides } from "./videoSources.ts";

type Game = VideoOverrides[string];
export type Slot = Region | "default";
/** Saisie en cours : du texte, pour garder une valeur incomplète à l'écran */
export interface Draft { sources: Record<Region, string>; times: Record<string, Record<Slot, string>>; /** Vidéos dédiées, par contre */ custom: Record<string, Record<Region, string>> }
/** Ce que le navigateur envoie pour un match */
export interface Edit { sources: Record<Region, string | null>; times: Record<string, Record<Slot, number | null>>; custom: Record<string, Record<Region, string | null>> }
/** Match affiché dans la liste ; blocks : contres réalisés, même quand leur détail n'est pas importé */
export interface AdminGame { key: string; date: string; team: string; blocks: number; /** Statistiques importées */ played: boolean }

/** Résultat de la détection pour une région ; starts : départ de chaque contre repéré dans les chapitres */
export interface Found { id: string | null; title?: string; channel?: string; starts?: Record<string, number>; failed?: boolean; reason?: string; /** Ce qui a été vu, pour comprendre un échec */ detail?: string }

/** Adresse de recherche de la vidéo d'un match pour une région, à ouvrir à la main */
export function videoSearch(region: Region, team: string, date: string): { label: string; url: string } {
  const { name, channel, words } = SEARCHES[region], q = words(team, date);
  return { label: name, url: region === "zh" ? `https://search.bilibili.com/video?${new URLSearchParams({ keyword: q })}` : channel ? `https://www.youtube.com/channel/${channel}/search?${new URLSearchParams({ query: q })}` : `https://www.youtube.com/results?${new URLSearchParams({ search_query: q })}` };
}

const ID = /^[\w-]{11}$/;
/** Identifiant YouTube tiré d'un identifiant brut ou d'une adresse (watch, youtu.be, embed, shorts, live) ; sinon null */
export function youtubeId(text: string): string | null {
  const t = text.trim();
  if (ID.test(t)) return t;
  let url: URL;
  try { url = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`); } catch { return null; }
  const host = url.hostname.replace(/^(www|m|music)\./, ""), path = url.pathname.split("/").filter(Boolean);
  const id = host === "youtu.be" ? path[0] : host === "youtube.com" || host === "youtube-nocookie.com" ? (/^(embed|shorts|live|v)$/.test(path[0] ?? "") ? path[1] : url.searchParams.get("v")) : null;
  return id && ID.test(id) ? id : null;
}

/** Identifiant accepté pour cette région : YouTube partout, Bilibili (BV… ou adresse) pour zh */
export function videoId(text: string, region: Region): string | null {
  const bv = region === "zh" ? /(?:^|bilibili\.com\/(?:video\/|.*[?&]bvid=))(BV[0-9A-Za-z]{10})(?![0-9A-Za-z])/.exec(text.trim())?.[1] : undefined;
  return bv && isBilibili(bv) ? bv : youtubeId(text);
}

/** 83, 83s, 1:23, 1:02:03 ou 1m23s → secondes ; sinon null */
export function seconds(text: string): number | null {
  const t = text.trim().toLowerCase(), clock = /^(?:(\d+):)?(\d+):([0-5]?\d)$/.exec(t), units = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(t), m = clock ?? (t ? units : null);
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : null;
}
export const clockText = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

const map = <K extends string, A, B>(o: Record<K, A>, f: (a: A) => B) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v as A)])) as Record<K, B>;
const slots = (b: BlockOverride): Record<Slot, number | null> => ({ ...b.startTimes, default: b.defaultStartTime });
const editOf = (g: Game): Edit => ({ sources: g.sources, times: Object.fromEntries(g.blocks.map((b) => [b.id, slots(b)])), custom: Object.fromEntries(g.blocks.map((b) => [b.id, Object.fromEntries(REGIONS.map((r) => [r, b.customSources?.[r] ?? null])) as Record<Region, string | null>])) });

export const draftOf = (g: Game): Draft => { const e = editOf(g); return { sources: map(e.sources, (v) => v ?? ""), times: map(e.times, (t) => map(t, (v) => (v == null ? "" : String(v)))), custom: map(e.custom, (c) => map(c, (v) => v ?? "")) }; };

/** Valeurs à enregistrer et nombre de cases mal remplies */
export function readDraft(d: Draft): { edit: Edit; errors: number } {
  let errors = 0;
  const read = <T,>(f: (s: string) => T | null) => (s: string) => { if (!s.trim()) return null; const v = f(s); if (v === null) errors++; return v; };
  const ids = (x: Record<Region, string>) => Object.fromEntries(Object.entries(x).map(([r, v]) => [r, read((s) => videoId(s, r as Region))(v)])) as Record<Region, string | null>;
  return { edit: { sources: ids(d.sources), times: map(d.times, (t) => map(t, read(seconds))), custom: map(d.custom, ids) }, errors };
}
/** Vidéo jouée pour ce contre dans cette région : la sienne, sinon celle du match */
export const videoOf = (d: Draft, block: string, r: Region): string | null => videoId(d.custom[block]?.[r] ?? "", r) ?? videoId(d.sources[r], r);
/** Ce contre utilise-t-il une autre vidéo que celle du match ? */
export const isCustom = (d: Draft, block: string) => REGIONS.some((r) => { const own = videoId(d.custom[block]?.[r] ?? "", r); return !!own && own !== videoId(d.sources[r], r); });
/** Reporte les vidéos trouvées dans les champs vides. Une valeur déjà saisie, vidéo ou départ, n'est jamais remplacée. */
export function fillDraft(d: Draft, found: Partial<Record<Region, Found>>): { draft: Draft; filled: Region[]; times: number } {
  const out: Draft = { ...d, sources: { ...d.sources }, times: map(d.times, (t) => ({ ...t })) }, filled: Region[] = [];
  let times = 0;
  for (const [r, f] of Object.entries(found) as [Region, Found][]) {
    if (!f?.id) continue;
    if (!out.sources[r].trim()) { out.sources[r] = f.id; filled.push(r); }
    // Un départ ne vaut que pour la vidéo où il a été repéré.
    for (const [id, s] of Object.entries(f.starts ?? {})) if (videoOf(out, id, r) === f.id && out.times[id] && !out.times[id][r].trim()) { out.times[id][r] = String(s); times++; }
  }
  return { draft: out, filled, times };
}
export const changed = (g: Game, d: Draft) => { const { edit, errors } = readDraft(d); return errors > 0 || JSON.stringify(edit) !== JSON.stringify(editOf(g)); };
