// Où et comment chercher la vidéo d'un match, par région. Partagé par /admin-videos et par le robot quotidien.

/** Équipes telles que les écrivent NBA Japan et le compte NBA de Bilibili (chinois simplifié) */
export const LOCAL = {
  "Atlanta Hawks": { ja: "ホークス", zh: "老鹰" }, "Boston Celtics": { ja: "セルティックス", zh: "凯尔特人" }, "Brooklyn Nets": { ja: "ネッツ", zh: "篮网" },
  "Charlotte Hornets": { ja: "ホーネッツ", zh: "黄蜂" }, "Chicago Bulls": { ja: "ブルズ", zh: "公牛" }, "Cleveland Cavaliers": { ja: "キャバリアーズ", zh: "骑士" },
  "Dallas Mavericks": { ja: "マーベリックス", zh: "独行侠" }, "Denver Nuggets": { ja: "ナゲッツ", zh: "掘金" }, "Detroit Pistons": { ja: "ピストンズ", zh: "活塞" },
  "Golden State Warriors": { ja: "ウォリアーズ", zh: "勇士" }, "Houston Rockets": { ja: "ロケッツ", zh: "火箭" }, "Indiana Pacers": { ja: "ペイサーズ", zh: "步行者" },
  "LA Clippers": { ja: "クリッパーズ", zh: "快船" }, "Los Angeles Lakers": { ja: "レイカーズ", zh: "湖人" }, "Memphis Grizzlies": { ja: "グリズリーズ", zh: "灰熊" },
  "Miami Heat": { ja: "ヒート", zh: "热火" }, "Milwaukee Bucks": { ja: "バックス", zh: "雄鹿" }, "Minnesota Timberwolves": { ja: "ティンバーウルブズ", zh: "森林狼" },
  "New Orleans Pelicans": { ja: "ペリカンズ", zh: "鹈鹕" }, "New York Knicks": { ja: "ニックス", zh: "尼克斯" }, "Oklahoma City Thunder": { ja: "サンダー", zh: "雷霆" },
  "Orlando Magic": { ja: "マジック", zh: "魔术" }, "Philadelphia 76ers": { ja: "シクサーズ", zh: "76人" }, "Phoenix Suns": { ja: "サンズ", zh: "太阳" },
  "Portland Trail Blazers": { ja: "ブレイザーズ", zh: "开拓者" }, "Sacramento Kings": { ja: "キングス", zh: "国王" }, "Toronto Raptors": { ja: "ラプターズ", zh: "猛龙" },
  "Utah Jazz": { ja: "ジャズ", zh: "爵士" }, "Washington Wizards": { ja: "ウィザーズ", zh: "奇才" },
};
/** Autres noms courants dans les titres en alphabet latin */
const NICKS = { "Philadelphia 76ers": ["76ers", "sixers"], "Cleveland Cavaliers": ["cavaliers", "cavs"], "Dallas Mavericks": ["mavericks", "mavs"], "Minnesota Timberwolves": ["timberwolves", "wolves"], "Oklahoma City Thunder": ["thunder", "okc"] };

const short = (team) => (team === "Philadelphia 76ers" ? "Sixers" : team.split(" ").at(-1));
const usDate = (date) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

/** Compte « NBA » de Bilibili, vérifié comme officiel (NBA官方账号) */
export const BILIBILI_NBA = 1744580599;

/**
 * Chaînes officielles et mots à chercher. Seule la chaîne NBA date ses titres : ailleurs, ajouter la date fausserait la recherche.
 * `fr` : « NBA Extra - beIN SPORTS France » (@nbaextra-beinsports) ; @nbaExtra est une autre chaîne, sans lien avec beIN.
 * `then` : chaîne cherchée ensuite, si la première n'a pas de résumé complet.
 * @typedef {{ name: string, channel?: string, words: (team: string, date: string) => string, then?: Search }} Search
 * @type {Record<import("../../lib/videoSources").Region, Search>}
 */
export const SEARCHES = {
  // Prime Video d'abord : son résumé se lit sur le site, alors que YouTube y refuse ceux de NBA Extra (constaté en France le 1er janvier 2027).
  fr: { name: "Prime Video Sport France", channel: "UCAbK-X3uoh2v9ytK4K0J3_Q", words: (t) => `Spurs ${short(t)} résumé complet du match`, then: { name: "NBA Extra", channel: "UCcMGbm0EYWh1SZZ8MsM75tw", words: (t) => `Résumé Spurs ${short(t)}` } },
  us: { name: "NBA", channel: "UCWJ2lWNubArHWmf3FIHbfcQ", words: (t, d) => `Spurs ${t === "Philadelphia 76ers" ? "76ers" : short(t)} Full Game Highlights ${usDate(d)}` },
  // Aucune chaîne fixe en anglais pour l'Europe : recherche à la main seulement.
  en: { name: "YouTube", words: (t, d) => `Spurs ${short(t)} highlights ${usDate(d)}` },
  es: { name: "NBA en Español", channel: "UCaAliIxQQlrKfrkYucaScYw", words: (t) => `Spurs ${short(t)}` },
  pt: { name: "NBA Brasil", channel: "UCsiCOcr5SZAWlJMfcw9P__w", words: (t) => `Spurs ${short(t)}` },
  zh: { name: "Bilibili", words: (t) => `NBA官方 马刺 ${LOCAL[t]?.zh ?? short(t)} 文班亚马 集锦` },
  ja: { name: "NBA Japan", channel: "UCPVpbXIiIDwDKVvu68-Vb-A", words: (t) => `スパーズ ${LOCAL[t]?.ja ?? short(t)}` },
};

/** Flux cherchés automatiquement, par /admin-videos et chaque matin */
export const AUTO = ["fr", "us", "es", "pt", "zh", "ja"];

const norm = (text) => text.normalize("NFKC").toLowerCase();
/** Adversaires des Spurs cités dans un texte, en alphabet latin, en japonais ou en chinois simplifié */
export function namedTeams(text) {
  const t = norm(text);
  return Object.keys(LOCAL).filter((team) => (NICKS[team] ?? [short(team).toLowerCase()]).some((w) => new RegExp(`\\b${w}\\b`).test(t)) || t.includes(norm(LOCAL[team].ja)) || t.includes(LOCAL[team].zh));
}
export const aboutSpurs = (text) => /spurs|san antonio|wemb|ウェンバン|スパーズ|文班|马刺/.test(norm(text));
export { usDate };
