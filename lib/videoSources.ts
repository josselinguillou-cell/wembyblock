import type { Clip, WembyData } from "./types";

export type VideoSourceName = "us_global" | "europe" | "fr" | "es" | "br" | "jp" | "asia";
export interface VideoSource { source: VideoSourceName; youtubeId: string; channel: string; /** Contre moins 5 s ; null si l'instant n'est pas repéré */ start: number | null }

const EUROPE = new Set("AD AL AT BA BE BG CH CY CZ DE DK EE FI GB GR HR HU IE IS IT LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS SE SI SK SM TR UA VA XK".split(" "));
const ASIA = new Set(["CN", "TW", "HK", "MO", "SG"]);

/** Ordre de lecture selon le pays (adresse IP) et la langue du navigateur ; la première règle qui convient l'emporte. */
export function regionPriority(country: string | null | undefined, language: string | null | undefined): VideoSourceName[] {
  const speaks = (l: string) => (language ?? "").toLowerCase().split("-")[0] === l;
  if (country === "FR" || speaks("fr")) return ["fr", "europe", "us_global"];
  if (country === "ES" || speaks("es")) return ["es", "europe", "us_global"];
  if (country === "PT") return ["br", "europe", "us_global"];
  if (country === "BR" || speaks("pt")) return ["br", "us_global", "europe"];
  if (country === "JP" || speaks("ja")) return ["jp", "us_global", "europe"];
  if (ASIA.has(country ?? "") || speaks("zh")) return ["asia", "us_global", "europe"];
  if (EUROPE.has(country ?? "")) return ["europe", "us_global", "fr"];
  return ["us_global", "europe", "fr"];
}

type Playable = Pick<Partial<Clip>, "youtubeId" | "startTime" | "gameId" | "eventId"> & { date: string };

/** Toutes les vidéos connues pour un contre, une seule fois chacune */
export function sourcesOf(d: Pick<WembyData, "videos">, c: Playable): VideoSource[] {
  const list = (d.videos?.[c.date]?.videoSources ?? []).map((s): VideoSource => ({ source: s.source, youtubeId: s.youtubeId, channel: s.channel, start: s.starts?.[`${c.gameId}-${c.eventId}`] ?? null }));
  // youtubeId et startTime du clip font foi pour la source principale : ils tiennent compte des calages à la main.
  if (c.youtubeId) {
    const main = list.find((s) => s.source === "us_global"), channel = main?.youtubeId === c.youtubeId ? main.channel : "";
    list.splice(main ? list.indexOf(main) : 0, main ? 1 : 0, { source: "us_global", youtubeId: c.youtubeId, channel, start: c.startTime ?? null });
  }
  return list.filter((s) => /^[\w-]{11}$/.test(s.youtubeId));
}

/** Sources essayées automatiquement, dans l'ordre du visiteur. S'il n'en existe aucune, on prend celles des autres régions. */
export function playlist(all: VideoSource[], order: VideoSourceName[]): VideoSource[] {
  const wanted = order.flatMap((o) => all.filter((s) => s.source === o)), list = wanted.length ? wanted : all;
  return list.filter((s, i) => list.findIndex((x) => x.youtubeId === s.youtubeId) === i);
}
