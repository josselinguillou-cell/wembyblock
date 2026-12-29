import type { Clip, WembyData } from "./types";

/** Flux régionaux, dans l'ordre du sélecteur. Ce sont aussi les langues du site. */
export const REGIONS = ["fr", "en", "es", "pt", "zh", "ja"] as const;
export type Region = (typeof REGIONS)[number];
type PerRegion<T> = Record<Region, T | null>;

/** Un contre dans video_overrides.json ; id : gameId-eventId, q2-10:49 tant que la NBA ne l'a pas fourni, ou palier-700 tant que le contre d'un palier n'est pas détaillé (quarter, clock et victimName sont alors vides). Les secondes sont déjà diminuées de 5 s. */
export interface BlockOverride { id: string; quarter: number | null; clock: string | null; victimName: string | null; defaultStartTime: number | null; startTimes: PerRegion<number>; /** Vidéos propres à ce contre, quand le résumé du match ne le montre pas. startTimes[région] vaut alors pour cette vidéo. */ customSources?: Partial<PerRegion<string>> }
/** Clé : YYYY-MM-DD-OPP */
export type VideoOverrides = Record<string, { sources: PerRegion<string>; blocks: BlockOverride[] }>;

/** Chaînes trouvées par le robot Python, rangées dans `videos` */
export type VideoSourceName = "us_global" | "europe" | "fr" | "es" | "br" | "jp" | "asia";
const FOUND: Record<Region, VideoSourceName> = { fr: "fr", en: "us_global", es: "es", pt: "br", zh: "asia", ja: "jp" };

/** Identifiant Bilibili (BV…), accepté pour le flux zh seulement ; les autres identifiants viennent de YouTube. */
export const isBilibili = (id: string) => /^BV[0-9A-Za-z]{10}$/.test(id);
export const watchUrl = (id: string, start = 0) => (isBilibili(id) ? `https://www.bilibili.com/video/${id}/${start ? `?t=${start}` : ""}` : `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ""}`);
export const siteOf = (id: string) => (isBilibili(id) ? "Bilibili" : "YouTube");

/** region null : NBA Europe, dernier recours hors du sélecteur */
export interface VideoSource { region: Region | null; /** Vidéo propre à ce contre, lue avant celles du match */ custom?: true; /** YouTube, ou Bilibili pour zh */ youtubeId: string; channel: string; /** Contre moins 5 s ; null si l'instant n'est pas repéré */ start: number | null }

const ORDER: Record<Region, Region[]> = {
  fr: ["fr", "en", "es", "pt", "ja", "zh"],
  en: ["en", "fr", "es", "pt", "ja", "zh"],
  es: ["es", "en", "pt", "fr", "ja", "zh"],
  pt: ["pt", "en", "es", "fr", "ja", "zh"],
  zh: ["zh", "en", "ja", "fr", "es", "pt"],
  ja: ["ja", "en", "zh", "fr", "es", "pt"],
};
const COUNTRIES: Partial<Record<Region, string>> = {
  fr: "FR BE CH",
  es: "ES AR BO CL CO CR CU DO EC GT HN MX NI PA PE PR PY SV UY VE",
  pt: "BR PT",
  zh: "CN TW HK SG",
  ja: "JP",
};

/** Ordre des flux selon le pays. La langue départage le Canada et décide seule quand le pays est inconnu. */
export function regionOrder(country: string | null | undefined, language: Region): Region[] {
  if (!country) return ORDER[language];
  if (country === "CA") return ORDER[language === "fr" ? "fr" : "en"];
  return ORDER[REGIONS.find((r) => COUNTRIES[r]?.split(" ").includes(country)) ?? "en"];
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
    if (region === "en" && c.youtubeId) return [{ region, youtubeId: c.youtubeId, channel: channel(c.youtubeId), start: c.startTime ?? null }];
    const s = found.find((x) => x.source === FOUND[region]);
    return s ? [{ region, youtubeId: s.youtubeId, channel: s.channel, start: s.starts?.[id] ?? null }] : [];
  });
  const europe = found.find((s) => s.source === "europe");
  if (europe) list.push({ region: null, youtubeId: europe.youtubeId, channel: europe.channel, start: europe.starts?.[id] ?? null });
  return list.filter((s) => /^[\w-]{11}$/.test(s.youtubeId) || (s.region === "zh" && isBilibili(s.youtubeId)));
}

/** Sources dans l'ordre du visiteur, chaque vidéo une seule fois : d'abord les vidéos dédiées au contre, puis celles du match. `first` : flux choisi à la main. */
export function playlist(all: VideoSource[], order: Region[], first: Region | null = null): VideoSource[] {
  const ranked = [first, ...order, null].flatMap((o, i) => (o || i ? all.filter((s) => s.region === o) : [])), list = [...ranked.filter((s) => s.custom), ...ranked.filter((s) => !s.custom)];
  return list.filter((s, i) => list.findIndex((x) => x.youtubeId === s.youtubeId) === i);
}
