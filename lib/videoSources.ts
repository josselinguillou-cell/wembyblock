import { recapSkip } from "./recapSkips.ts";
import type { Clip, WembyData } from "./types";

/** Flux, dans l'ordre du sélecteur : les langues du site, et `us` pour la chaîne NBA américaine, bloquée hors des pays de READABLE.us. */
export const REGIONS = ["fr", "us", "en", "es", "pt", "zh", "ja"] as const;
export type Region = (typeof REGIONS)[number];
type PerRegion<T> = Record<Region, T | null>;

/** Un contre dans video_overrides.json ; id : gameId-eventId, q2-10:49 tant que la NBA ne l'a pas fourni, ou palier-700 tant que le contre d'un palier n'est pas détaillé (quarter, clock et victimName sont alors vides). Les secondes sont déjà diminuées de 5 s. */
export interface BlockOverride { id: string; quarter: number | null; clock: string | null; victimName: string | null; defaultStartTime: number | null; startTimes: PerRegion<number>; /** Vidéos propres à ce contre, quand le résumé du match ne le montre pas. startTimes[région] vaut alors pour cette vidéo. */ customSources?: Partial<PerRegion<string>> }
/** Clé : YYYY-MM-DD-OPP */
export type VideoOverrides = Record<string, { sources: PerRegion<string>; blocks: BlockOverride[] }>;

/** Chaînes trouvées par le robot Python, rangées dans `videos` */
export type VideoSourceName = "us_global" | "europe" | "fr" | "es" | "br" | "jp" | "asia";
const FOUND: Partial<Record<Region, VideoSourceName>> = { fr: "fr", us: "us_global", es: "es", pt: "br", zh: "asia", ja: "jp" };

/** Identifiant Bilibili (BV…), accepté pour le flux zh seulement ; les autres identifiants viennent de YouTube. */
export const isBilibili = (id: string) => /^BV[0-9A-Za-z]{10}$/.test(id);
export const watchUrl = (id: string, start = 0) => (isBilibili(id) ? `https://www.bilibili.com/video/${id}/${start ? `?t=${start}` : ""}` : `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ""}`);
export const siteOf = (id: string) => (isBilibili(id) ? "Bilibili" : "YouTube");

/** region null : NBA Europe, dernier recours hors du sélecteur */
export interface VideoSource { region: Region | null; /** Vidéo propre à ce contre, lue avant celles du match */ custom?: true; /** YouTube, ou Bilibili pour zh */ youtubeId: string; channel: string; /** Contre moins 5 s ; null si l'instant n'est pas repéré */ start: number | null; /** Publicité à passer au début du résumé, quand l'instant du contre n'est pas repéré */ skip?: number }

const ORDER: Record<Region, Region[]> = {
  fr: ["fr", "us", "en", "es", "pt", "ja", "zh"],
  us: ["us", "en", "fr", "es", "pt", "ja", "zh"],
  en: ["us", "en", "fr", "es", "pt", "ja", "zh"],
  es: ["es", "us", "en", "pt", "fr", "ja", "zh"],
  pt: ["pt", "us", "en", "es", "fr", "ja", "zh"],
  zh: ["zh", "us", "en", "ja", "fr", "es", "pt"],
  ja: ["ja", "us", "en", "zh", "fr", "es", "pt"],
};
const COUNTRIES: Partial<Record<Region, string>> = {
  fr: "FR BE CH",
  es: "ES AR BO CL CO CR CU DO EC GT HN MX NI PA PE PR PY SV UY VE",
  pt: "BR PT",
  zh: "CN TW HK SG",
  ja: "JP",
};

/** Pays où la NBA autorise les vidéos de deux chaînes, relevés le 1er janvier 2027 par l'API YouTube : NBA pour `us`, NBA Extra pour `fr`. */
const READABLE: Partial<Record<Region, string>> = {
  us: "AR AU BR CA CL CO DO GU ID IN JM JP MN MX MY NZ PE PH PR SG TH US VE VN",
  fr: "BL FR GF GP MF MQ NC PF PM RE TF WF YT",
};

/** Ordre des flux selon le pays, sans ceux qui y sont bloqués : `playlist` les garde en tout dernier. La langue départage le Canada et décide seule quand le pays est inconnu. */
export function regionOrder(country: string | null | undefined, language: Region): Region[] {
  if (!country) return ORDER[language];
  const order = ORDER[country === "CA" ? (language === "fr" ? "fr" : "en") : REGIONS.find((r) => COUNTRIES[r]?.split(" ").includes(country)) ?? "en"];
  return order.filter((r) => READABLE[r]?.split(" ").includes(country) ?? true);
}

type Playable = Pick<Partial<Clip>, "youtubeId" | "startTime" | "gameId" | "eventId" | "quarter" | "clock"> & { date: string; opponent: string; n?: number };

/** Toutes les vidéos connues pour un contre. video_overrides.json fait foi ; un match qui n'y est pas encore utilise ce que le robot a trouvé. */
export function sourcesOf(d: Pick<WembyData, "videos" | "overrides">, c: Playable): VideoSource[] {
  const id = c.n ? `palier-${c.n}`  : c.eventId != null ? `${c.gameId}-${c.eventId}` : `q${c.quarter}-${c.clock}`, found = d.videos?.[c.date]?.videoSources ?? [], game = d.overrides?.[`${c.date}-${c.opponent}`], block = game?.blocks.find((b) => b.id === id);
  const channel = (v: string) => found.find((s) => s.youtubeId === v)?.channel ?? "";
  const list = REGIONS.flatMap((region): VideoSource[] => {
    if (game) {
      const own = block?.customSources?.[region], v = game.sources[region], start = block?.startTimes[region] ?? block?.defaultStartTime ?? null;
      // Le départ d'une région vaut pour sa vidéo dédiée : dans la vidéo du match, l'instant est alors inconnu.
      return [...(own ? [{ region, custom: true as const, youtubeId: own, channel: channel(own), start }] : []), ...(v && v !== own ? [{ region, youtubeId: v, channel: channel(v), start: own ? null : start }] : [])];
    }
    if (region === "us" && c.youtubeId) return [{ region, youtubeId: c.youtubeId, channel: channel(c.youtubeId), start: c.startTime ?? null }];
    const s = found.find((x) => x.source === FOUND[region]);
    return s ? [{ region, youtubeId: s.youtubeId, channel: s.channel, start: s.starts?.[id] ?? null }] : [];
  });
  const europe = found.find((s) => s.source === "europe");
  if (europe) list.push({ region: null, youtubeId: europe.youtubeId, channel: europe.channel, start: europe.starts?.[id] ?? null });
  return list.filter((s) => /^[\w-]{11}$/.test(s.youtubeId) || (s.region === "zh" && isBilibili(s.youtubeId))).map((s) => { const skip = s.custom || s.start != null ? 0 : recapSkip(s.youtubeId); return skip ? { ...s, skip } : s; });
}

/** Sources dans l'ordre du visiteur, chaque vidéo une seule fois : d'abord les vidéos dédiées au contre, puis celles du match. Dans chaque groupe, les flux absents de `order`, le plus souvent bloqués dans ce pays, passent en dernier. `first` : flux choisi à la main. */
export function playlist(all: VideoSource[], order: Region[], first: Region | null = null): VideoSource[] {
  const blocked = REGIONS.filter((r) => !order.includes(r)), ranked = [first, ...order, null, ...blocked].flatMap((o, i) => (o || i ? all.filter((s) => s.region === o) : [])), list = [...ranked.filter((s) => s.custom), ...ranked.filter((s) => !s.custom)];
  return list.filter((s, i) => list.findIndex((x) => x.youtubeId === s.youtubeId) === i);
}
