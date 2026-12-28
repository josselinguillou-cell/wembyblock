import type { BlockOverride, Region, VideoOverrides } from "./videoSources";

type Game = VideoOverrides[string];
export type Slot = Region | "default";
/** Saisie en cours : du texte, pour garder une valeur incomplète à l'écran */
export interface Draft { sources: Record<Region, string>; times: Record<string, Record<Slot, string>> }
/** Ce que le navigateur envoie pour un match */
export interface Edit { sources: Record<Region, string | null>; times: Record<string, Record<Slot, number | null>> }
/** Match affiché dans la liste ; blocks : contres réalisés, même quand leur détail n'est pas importé */
export interface AdminGame { key: string; date: string; team: string; blocks: number }

/** « NBA Extra - beIN SPORTS France » (@nbaextra-beinsports) ; @nbaExtra est une autre chaîne, sans lien avec beIN. */
const NBA_EXTRA = "https://www.youtube.com/channel/UCcMGbm0EYWh1SZZ8MsM75tw/search";
/** Recherche dans la chaîne. Ses titres (« Résumé : SPURS @ KNICKS, … ») ne portent pas la date du match : l'ajouter fausserait la recherche. */
export const nbaExtraSearch = (team: string) => `${NBA_EXTRA}?${new URLSearchParams({ query: `Résumé Spurs ${team === "Philadelphia 76ers" ? "Sixers" : team.split(" ").at(-1)}` })}`;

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

/** 83, 83s, 1:23, 1:02:03 ou 1m23s → secondes ; sinon null */
export function seconds(text: string): number | null {
  const t = text.trim().toLowerCase(), clock = /^(?:(\d+):)?(\d+):([0-5]?\d)$/.exec(t), units = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(t), m = clock ?? (t ? units : null);
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : null;
}
export const clockText = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

const map = <K extends string, A, B>(o: Record<K, A>, f: (a: A) => B) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v as A)])) as Record<K, B>;
const slots = (b: BlockOverride): Record<Slot, number | null> => ({ ...b.startTimes, default: b.defaultStartTime });
const editOf = (g: Game): Edit => ({ sources: g.sources, times: Object.fromEntries(g.blocks.map((b) => [b.id, slots(b)])) });

export const draftOf = (g: Game): Draft => { const e = editOf(g); return { sources: map(e.sources, (v) => v ?? ""), times: map(e.times, (t) => map(t, (v) => (v == null ? "" : String(v)))) }; };

/** Valeurs à enregistrer et nombre de cases mal remplies */
export function readDraft(d: Draft): { edit: Edit; errors: number } {
  let errors = 0;
  const read = <T,>(f: (s: string) => T | null) => (s: string) => { if (!s.trim()) return null; const v = f(s); if (v === null) errors++; return v; };
  return { edit: { sources: map(d.sources, read(youtubeId)), times: map(d.times, (t) => map(t, read(seconds))) }, errors };
}
export const changed = (g: Game, d: Draft) => { const { edit, errors } = readDraft(d); return errors > 0 || JSON.stringify(edit) !== JSON.stringify(editOf(g)); };
