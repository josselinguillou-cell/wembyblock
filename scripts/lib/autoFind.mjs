// Détection des vidéos d'un match. YouTube : API Data v3 si une clé est fournie, sinon lecture des pages publiques.
// Bilibili : recherche publique, limitée au compte officiel de la NBA. Un refus d'un service est signalé, jamais contourné.
import { aboutSpurs, AUTO, BILIBILI_NBA, namedTeams, SEARCHES, usDate } from "./videoSearch.mjs";

const LEAD = 5, DAY = 864e5, WINDOW_DAYS = 4, LONGEST = 2700, SHORT_RECAP = 240, CLEAR_RECAP = 540;
const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; video-finder)", "Accept-Language": "en-US,en" };

/** Erreur dont le texte peut être montré */
class Shown extends Error {}

const decode = (s) => s.replace(/<[^>]+>/g, "").replace(/&(amp|quot|lt|gt|#39);/g, (_, e) => ({ amp: "&", quot: '"', lt: "<", gt: ">", "#39": "'" })[e]);
const isoSeconds = (s) => { const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(s ?? ""); return m ? m.slice(1).reduce((n, x, i) => n + Number(x ?? 0) * [86400, 3600, 60, 1][i], 0) : null; };
const clockSeconds = (s) => (/^\d+(:\d+)+$/.test(s ?? "") ? s.split(":").reduce((n, x) => n * 60 + Number(x), 0) : null);

/** « 2 days ago » ou « 2d ago » → âge en jours, [au moins, moins de], car YouTube arrondit ; null si illisible */
export function ageRange(text) {
  const m = /(\d+)\s*(mo|[mhdwy])[a-z]*\s+ago/i.exec((text ?? "").replace(/(\d+\s*)months?/i, "$1mo"));
  if (!m) return null;
  const unit = { m: 1 / 1440, h: 1 / 24, d: 1, w: 7, mo: 31, y: 366 }[m[2].toLowerCase()], n = Number(m[1]);
  return [n * unit * 0.95, (n + 1) * unit];
}

const RECAP = /full game highlights|game recap|résumé|resumen|melhores momentos|ロングハイライト|全场/;
/** Résumé complet du match, et non les seules actions d'un joueur : annoncé par le titre (4 minutes au moins), sinon reconnu à sa longueur (9 minutes au moins). */
const isRecap = (title, duration, teams) => (RECAP.test(title) || (title.includes("集锦") && title.includes("马刺") && teams.length > 0) ? duration == null || duration >= SHORT_RECAP : duration >= CLEAR_RECAP);
/**
 * Note d'une vidéo pour ce match, ou null si elle ne lui correspond pas. L'adversaire est attendu dans le titre, à défaut dans la description.
 * `partial` : description pas encore connue en entier.
 */
export function score(v, team, date, partial = false) {
  const title = v.title.normalize("NFKC").toLowerCase(), named = namedTeams(v.title), inTitle = named.includes(team);
  if (v.duration > LONGEST) return null;
  if (v.published && (v.published < Date.parse(date) || v.published > Date.parse(date) + (WINDOW_DAYS + 1) * DAY)) return null;
  if (/resultados resumen/.test(title)) return null; // tous les matchs de la soirée (NBA en Español)
  if (!aboutSpurs(v.title) || !isRecap(title, v.duration, named)) return null;
  if (!inTitle && (named.length || (!partial && !namedTeams(v.description ?? "").includes(team)))) return null;
  return (inTitle ? 4 : 0) + (RECAP.test(title) ? 3 : 0) + (title.includes("full game highlights") && title.includes(usDate(date).toLowerCase()) ? 4 : 0)
    - (title.startsWith("extended") ? 1 : 0) - (named.length > 1 ? 2 : 0) - (/preview|previa|prévia|直接対決/.test(title) ? 6 : 0) + ((v.duration ?? 0) >= 240 ? 1 : 0);
}
/** Vidéos possibles, la meilleure d'abord ; à égalité, l'ordre de la recherche est gardé. */
export const rank = (list, team, date, partial) => list.map((v) => [score(v, team, date, partial), v]).filter(([s]) => s !== null).sort((a, b) => b[0] - a[0]).map(([, v]) => v);

/** Chapitres horodatés d'une description : « 1:23 Titre » en début de ligne */
export const chaptersOf = (description) => (description ?? "").split("\n").flatMap((line) => { const m = /^\W{0,3}((?:\d{1,2}:)?\d{1,2}:\d{2})\)?\s*[-–—:|]?\s*(\S.*)$/.exec(line.trim()); return m ? [{ title: m[2], start: clockSeconds(m[1]) }] : []; });

const plain = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** « contre » veut aussi dire « face à » : « Wemby contre les Knicks » n'est pas un contre. */
const isBlock = (title) => {
  const t = plain(title), wemby = /wemb|ウェンバン|文班/i.test(title.normalize("NFKC"));
  return wemby && (/\b(blocks?|blocked|blk|rejects?|rejection|swats?|tapon(es)?|tocos?|contres)\b|盖帽|封盖/.test(t) || title.normalize("NFKC").includes("ブロック") || (/\bcontre\b/.test(t) && !/\bcontre (les?|la|l'|un|une)\b/.test(t) && !namedTeams(title).length));
};
/** Départ (chapitre moins 5 s) de chaque contre. La victime nommée fait foi ; sinon l'ordre sert s'il y a autant de chapitres que de contres. */
export function blockStarts(description, blocks) {
  const found = chaptersOf(description).filter((c) => isBlock(c.title)), out = {};
  const surname = (b) => plain(b.victimName.replace(/\s+(Jr\.?|Sr\.?|II|III|IV)$/, "")).split(/[^a-z0-9]+/).filter(Boolean).at(-1), known = blocks.filter((b) => b.victimName);
  let named = false;
  for (const c of found) {
    const words = plain(c.title).split(/[^a-z0-9]+/), same = known.filter((b) => words.includes(surname(b)));
    if (!same.length) continue;
    named = true;
    const b = same.find((x) => !(x.id in out));
    if (b) out[b.id] = Math.max(0, c.start - LEAD);
  }
  if (!named && found.length === blocks.length) blocks.forEach((b, i) => { out[b.id] = Math.max(0, found[i].start - LEAD); });
  return out;
}

async function get(url, headers, service) {
  let r;
  try { r = await fetch(url, { headers, cache: "no-store", signal: AbortSignal.timeout(12_000) }); } catch { throw new Shown(`${service} ne répond pas.`); }
  return r;
}

/** Pays demandé à YouTube : une chaîne peut réserver ses vidéos au sien. */
const COUNTRY = { fr: "FR", us: "US", es: "ES", pt: "BR", ja: "JP" };

async function youtubeApi(region, { channel, words }, team, date, key) {
  const call = async (path, params) => {
    const r = await get(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams(params)}`, { "X-Goog-Api-Key": key }, "L'API YouTube"), x = await r.json().catch(() => ({}));
    if (r.ok) return x;
    const reason = `${x.error?.errors?.[0]?.reason ?? ""} ${x.error?.details?.map((d) => d.reason).join(" ") ?? ""}`;
    throw new Shown(/quota|rateLimit/i.test(reason) ? "Quota quotidien de l'API YouTube épuisé." : r.status === 400 || r.status === 403 ? "L'API YouTube refuse YOUTUBE_API_KEY : vérifiez la clé et que « YouTube Data API v3 » est activée." : `L'API YouTube a répondu par une erreur ${r.status}.`);
  };
  const from = Date.parse(date);
  const { items = [] } = await call("search", { part: "id", type: "video", channelId: channel, q: words(team, date), publishedAfter: new Date(from).toISOString(), publishedBefore: new Date(from + (WINDOW_DAYS + 1) * DAY).toISOString(), videoEmbeddable: "true", regionCode: COUNTRY[region], maxResults: "15" });
  const ids = items.map((x) => x.id?.videoId).filter(Boolean);
  if (!ids.length) return null;
  const { items: videos = [] } = await call("videos", { part: "snippet,contentDetails", id: ids.join(","), maxResults: "15" });
  const list = videos.map((v) => ({ id: v.id, title: v.snippet.title, channel: v.snippet.channelTitle, description: v.snippet.description, published: Date.parse(v.snippet.publishedAt), duration: isoSeconds(v.contentDetails?.duration) }));
  return rank(list.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)), team, date)[0] ?? null;
}

/** Objet JSON affecté à une variable dans une page */
function pageData(html, name) {
  const at = html.search(new RegExp(`${name}\\s*=\\s*\\{`));
  if (at < 0) return null;
  const from = html.indexOf("{", at);
  let depth = 0, quoted = false;
  for (let i = from; i < html.length; i++) {
    const c = html[i];
    if (quoted) { if (c === "\\") i++; else if (c === '"') quoted = false; } else if (c === '"') quoted = true; else if (c === "{") depth++; else if (c === "}" && !--depth) { try { return JSON.parse(html.slice(from, i + 1)); } catch { return null; } }
  }
  return null;
}
export function searchResults(html) {
  const data = pageData(html, "ytInitialData"), out = [], text = (x) => x?.simpleText ?? x?.runs?.map((r) => r.text).join("") ?? "";
  if (!data) return null;
  const walk = (o) => {
    if (!o || typeof o !== "object") return;
    const v = o.videoRenderer;
    if (v?.videoId) out.push({ id: v.videoId, title: text(v.title), description: text(v.descriptionSnippet), duration: clockSeconds(text(v.lengthText)), age: ageRange(text(v.publishedTimeText)) });
    else Object.values(o).forEach(walk);
  };
  walk(data);
  return out;
}
export function watchDetails(html) {
  const p = pageData(html, "ytInitialPlayerResponse"), d = p?.videoDetails, published = Date.parse(p?.microformat?.playerMicroformatRenderer?.publishDate ?? "");
  return d?.videoId && published ? { id: d.videoId, title: d.title, channel: d.author, channelId: d.channelId, description: d.shortDescription ?? "", published, duration: Number(d.lengthSeconds) || null } : null;
}

async function youtubePages(region, { name, channel, words }, team, date) {
  const refused = "YouTube refuse la recherche automatique depuis ce serveur : ajoutez YOUTUBE_API_KEY.";
  const page = async (path, params) => {
    const r = await get(`https://www.youtube.com/${path}?${new URLSearchParams({ ...params, hl: "en", gl: COUNTRY[region] })}`, HEADERS, "YouTube");
    if (!r.ok || new URL(r.url || "https://www.youtube.com").hostname !== "www.youtube.com") throw new Shown(refused);
    return r.text();
  };
  const results = searchResults(await page(`channel/${channel}/search`, { query: words(team, date) }));
  if (!results) throw new Shown(refused);
  // L'âge affiché, arrondi, écarte les autres saisons ; la fiche donne ensuite la date exacte.
  const age = (Date.now() - Date.parse(date)) / DAY, close = results.filter((v) => !v.age || (v.age[0] <= age && v.age[1] >= age - WINDOW_DAYS - 1));
  let unread = 0;
  const tried = rank(close, team, date, true).slice(0, 3), full = [];
  for (const v of tried) {
    const d = watchDetails(await page("watch", { v: v.id }));
    if (!d) { unread++; continue; }
    if (d.channelId === channel) full.push(d);
    if (rank(full, team, date).length) break;
  }
  const found = rank(full, team, date)[0];
  if (found) return found;
  // Fiches illisibles depuis un serveur : la page de recherche suffit si elle date la vidéo à une semaine près, ou si le titre porte la date. Les chapitres manquent alors.
  if (tried.length && unread === tried.length) {
    const sure = tried.filter((v) => (v.age && v.age[1] - v.age[0] < 9) || v.title.includes(usDate(date)));
    const v = rank(sure, team, date)[0];
    if (v) return { ...v, channel: name };
    throw new Shown(refused);
  }
  return { id: null, detail: `${results.length} résultats, ${close.length} de cette période, ${tried.length} possibles : ${(tried.length ? tried : close.length ? close : results).slice(0, 3).map((v) => `${v.title} (${v.duration} s, ${v.age?.map(Math.round).join("-") ?? "âge inconnu"} j)`).join(" | ")}` };
}

async function bilibili(team, date) {
  const refused = "Bilibili refuse la recherche automatique : utilisez le bouton Bilibili, puis collez l'adresse.", from = Date.parse(date);
  const r = await get(`https://api.bilibili.com/x/web-interface/search/type?${new URLSearchParams({ search_type: "video", keyword: SEARCHES.zh.words(team, date), pubtime_begin_s: String(from / 1000), pubtime_end_s: String((from + (WINDOW_DAYS + 1) * DAY) / 1000) })}`, HEADERS, "Bilibili");
  const x = r.ok ? await r.json().catch(() => null) : null;
  if (x?.code !== 0) throw new Shown(refused);
  const list = (x.data?.result ?? []).filter((v) => v.mid === BILIBILI_NBA && /^BV[0-9A-Za-z]{10}$/.test(v.bvid)).map((v) => ({ id: v.bvid, title: decode(v.title), channel: v.author, description: v.description ?? "", published: v.pubdate * 1000, duration: clockSeconds(v.duration) }));
  return rank(list, team, date)[0] ?? null;
}

/**
 * Cherche les régions demandées, chacune de son côté : l'échec d'une région n'arrête pas les autres.
 * @param {{ team: string, date: string, blocks?: { id: string, victimName: string | null }[], regions?: import("../../lib/videoSources").Region[], key?: string }} match
 * @returns {Promise<Record<string, import("../../lib/adminVideos").Found>>}
 */
export async function findVideos({ team, date, blocks = [], regions = AUTO, key }) {
  const one = async (region) => {
    try {
      const look = (s) => (region === "zh" ? bilibili(team, date) : key ? youtubeApi(region, s, team, date, key) : youtubePages(region, s, team, date)), first = SEARCHES[region];
      let v = await look(first);
      if (!v?.id && first.then) v = (await look(first.then)) ?? v;
      return v?.id ? { id: v.id, title: v.title, channel: v.channel, starts: blockStarts(v.description, blocks) } : { id: null, reason: `Aucun résumé complet trouvé sur ${[first, first.then].filter(Boolean).map((s) => s.name).join(" ni ")} pour ce match.${region === "fr" && !key ? " Sans YOUTUBE_API_KEY, le serveur, hors de France, ne voit pas toutes ses vidéos." : ""}`, detail: v?.detail };
    } catch (e) {
      if (!(e instanceof Shown)) console.error("auto-find", region, e);
      return { id: null, failed: true, reason: e instanceof Shown ? e.message : "Réponse inattendue du service." };
    }
  };
  return Object.fromEntries(await Promise.all(regions.map(async (r) => [r, await one(r)])));
}
