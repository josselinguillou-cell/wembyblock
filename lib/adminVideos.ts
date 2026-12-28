import type { BlockOverride, Region, VideoOverrides } from "./videoSources";

type Game = VideoOverrides[string];
export type Slot = Region | "default";
/** Saisie en cours : du texte, pour garder une valeur incomplète à l'écran */
export interface Draft { sources: Record<Region, string>; times: Record<string, Record<Slot, string>> }
/** Ce que le navigateur envoie pour un match */
export interface Edit { sources: Record<Region, string | null>; times: Record<string, Record<Slot, number | null>> }
/** Match affiché dans la liste ; blocks : contres réalisés, même quand leur détail n'est pas importé */
export interface AdminGame { key: string; date: string; team: string; blocks: number }

/** Équipes telles que les écrivent NBA Japan et les chaînes en mandarin (usage de Taïwan, YouTube étant fermé en Chine continentale) */
const LOCAL: Record<string, { ja: string; zh: string }> = {
  "Atlanta Hawks": { ja: "ホークス", zh: "老鷹" }, "Boston Celtics": { ja: "セルティックス", zh: "塞爾提克" }, "Brooklyn Nets": { ja: "ネッツ", zh: "籃網" },
  "Charlotte Hornets": { ja: "ホーネッツ", zh: "黃蜂" }, "Chicago Bulls": { ja: "ブルズ", zh: "公牛" }, "Cleveland Cavaliers": { ja: "キャバリアーズ", zh: "騎士" },
  "Dallas Mavericks": { ja: "マーベリックス", zh: "獨行俠" }, "Denver Nuggets": { ja: "ナゲッツ", zh: "金塊" }, "Detroit Pistons": { ja: "ピストンズ", zh: "活塞" },
  "Golden State Warriors": { ja: "ウォリアーズ", zh: "勇士" }, "Houston Rockets": { ja: "ロケッツ", zh: "火箭" }, "Indiana Pacers": { ja: "ペイサーズ", zh: "溜馬" },
  "LA Clippers": { ja: "クリッパーズ", zh: "快艇" }, "Los Angeles Lakers": { ja: "レイカーズ", zh: "湖人" }, "Memphis Grizzlies": { ja: "グリズリーズ", zh: "灰熊" },
  "Miami Heat": { ja: "ヒート", zh: "熱火" }, "Milwaukee Bucks": { ja: "バックス", zh: "公鹿" }, "Minnesota Timberwolves": { ja: "ティンバーウルブズ", zh: "灰狼" },
  "New Orleans Pelicans": { ja: "ペリカンズ", zh: "鵜鶘" }, "New York Knicks": { ja: "ニックス", zh: "尼克" }, "Oklahoma City Thunder": { ja: "サンダー", zh: "雷霆" },
  "Orlando Magic": { ja: "マジック", zh: "魔術" }, "Philadelphia 76ers": { ja: "シクサーズ", zh: "76人" }, "Phoenix Suns": { ja: "サンズ", zh: "太陽" },
  "Portland Trail Blazers": { ja: "ブレイザーズ", zh: "拓荒者" }, "Sacramento Kings": { ja: "キングス", zh: "國王" }, "Toronto Raptors": { ja: "ラプターズ", zh: "暴龍" },
  "Utah Jazz": { ja: "ジャズ", zh: "爵士" }, "Washington Wizards": { ja: "ウィザーズ", zh: "巫師" },
};
const short = (team: string) => (team === "Philadelphia 76ers" ? "Sixers" : team.split(" ").at(-1)!);
const usDate = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
/** Un match du soir aux États-Unis se joue le lendemain à Taïwan */
const taiwanDate = (date: string) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return `${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月${d.getUTCDate()}日`; };

/**
 * Où chercher la vidéo d'un match pour chaque région : dans la chaîne officielle, sinon (`channel` absent) dans tout YouTube.
 * La date n'est ajoutée que là où elle aide : titres datés de la chaîne NBA, recherche générale en mandarin. Aucune chaîne NBA officielle en mandarin n'a été trouvée.
 * `fr` : « NBA Extra - beIN SPORTS France » (@nbaextra-beinsports) ; @nbaExtra est une autre chaîne, sans lien avec beIN.
 */
const SEARCHES: Record<Region, { name: string; channel?: string; words: (team: string, date: string) => string }> = {
  fr: { name: "NBA Extra", channel: "UCcMGbm0EYWh1SZZ8MsM75tw", words: (t) => `Résumé Spurs ${short(t)}` },
  en: { name: "NBA", channel: "UCWJ2lWNubArHWmf3FIHbfcQ", words: (t, d) => `Spurs ${t === "Philadelphia 76ers" ? "76ers" : short(t)} Full Game Highlights ${usDate(d)}` },
  es: { name: "NBA en Español", channel: "UCaAliIxQQlrKfrkYucaScYw", words: (t) => `Spurs ${short(t)}` },
  pt: { name: "NBA Brasil", channel: "UCsiCOcr5SZAWlJMfcw9P__w", words: (t) => `Spurs ${short(t)}` },
  zh: { name: "YouTube mandarin", words: (t, d) => `NBA 馬刺 ${LOCAL[t]?.zh ?? short(t)} 文班亞馬 精華 ${taiwanDate(d)}` },
  ja: { name: "NBA Japan", channel: "UCPVpbXIiIDwDKVvu68-Vb-A", words: (t) => `スパーズ ${LOCAL[t]?.ja ?? short(t)}` },
};
export function videoSearch(region: Region, team: string, date: string): { label: string; url: string } {
  const { name, channel, words } = SEARCHES[region], q = words(team, date);
  return { label: name, url: channel ? `https://www.youtube.com/channel/${channel}/search?${new URLSearchParams({ query: q })}` : `https://www.youtube.com/results?${new URLSearchParams({ search_query: q })}` };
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
