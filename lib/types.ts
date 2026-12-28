import type { VideoOverrides, VideoSourceName } from "./videoSources";

/** [coup d'envoi UTC, adversaire, 1 = domicile, salle] */
export type ScheduleRow = [string, string, number, string];
/** [date, adversaire, contres, saison] */
export type GameRow = [string, string, number, number];
/** [index du match, période, secondes restantes, x, y, zone, index du joueur, 1 = clutch] */
export type BlockRow = [number, number, number, number | null, number | null, number | null, number, number];

export interface Clip {
  gameId: string | null;
  eventId: number | null;
  date: string;
  opponent: string;
  /** Ex. "2026-27" */
  season: string;
  quarter: number;
  clock: string;
  victimName: string;
  shotType: "2PT" | "3PT";
  x: number | null;
  y: number | null;
  /** Position absente chez la NBA : "angle", distance publiée et angle estimé ; "place", tout est estimé */
  estimated?: "angle" | "place";
  youtubeId: string | null;
  /** Contre moins 5 secondes ; null si l'instant n'est pas repéré */
  startTime: number | null;
  fallbackSearchUrl: string;
  nbaPlayByPlayUrl: string | null;
}

export interface Milestone { n: number; date: string; opponent: string; victimName: string | null; clip: number | null; youtubeId: string | null; startTime: number | null }
/** season : nom affiché partout, ex. "2026-27" ; annee : année de début, utilisée comme clé */
export interface Season { season: string; annee: number; matchs: number; contres: number; pts: number; reb: number; ast: number; int: number; fg: number; tp: number }
export interface Victim { id: number; nom: string; poste: "G" | "F" | "C"; equipe: string; conf: string; total: number; c2026: number }
export interface Untouchable { nom: string; poste: string; equipe: string | null; statut: "S" | "J" | "A"; matchs: number; minutes: number; tirs: number; raquette: number; m26?: number; /** Saison en cours, à part des totaux ci-dessus ; estime : au prorata du temps de jeu */ saison?: { matchs: number; minutes: number; tirs: number; estime?: boolean } }
interface DuelTotals { matchs: number; victoires: number; wemby: number[]; rival: number[]; contresSubis?: number }
export interface Rival { nom: string; base: DuelTotals & { jusquA: number }; saison: (DuelTotals & { annee: number }) | null }
export interface RaceLine { nom: string; parMatch?: number[]; jalons?: [number, number][] }

export interface WembyData {
  updatedAt: string;
  leagueProfiles: LeagueProfile[];
  meta: { currentSeasonBPG: number; maj: string; saison: number; dernierMatch: string; victimesAu: string; presencesAu: string; statsAu: string; releveBlessures: string; source: string; playoffs: { contres: number; record: number } };
  model: BlockModel & { minutes: MinutesModel };
  wembanyama: { minutes: number; statut: string; retour: string; motif: string };
  zones: string[];
  teams: Record<string, string>;
  teamGames: Record<string, number>;
  schedule: ScheduleRow[];
  seasons: Season[];
  quarters2026: number[];
  minutesByQuarter: Record<string, number[]>;
  /** [valeur, rang, percentile, joueurs qualifiés] */
  percentiles: Record<string, Record<string, [number, number, number, number]>>;
  victims: Victim[];
  /** Vidéos officielles de chaque match ; starts : départ de chaque contre repéré, par gameId-eventId */
  videos?: Record<string, { videoSources?: { source: VideoSourceName; youtubeId: string; channel: string; title: string; starts?: Record<string, number> }[] }>;
  /** Contenu de video_overrides.json, chargé à part */
  overrides?: VideoOverrides;
  untouchables: Untouchable[];
  games: GameRow[];
  blocks: BlockRow[];
  clips: Clip[];
  threePointBlocks: { total: number; parSaison: Record<string, number>; jusquAu: string };
  careerHighGames: { date: string; opponent: string; blocks: number }[];
  rivals: Rival[];
  milestones: Milestone[];
  blockRace: RaceLine[];
}

export interface Player {
  id: string;
  name: string;
  pos: string;
  /** Minutes prévues pour ce match (après projectMinutes) */
  projectedMinutes: number;
  /** Tirs à moins de 3 m, pour 36 min */
  paintFGA_per36: number;
  /** Tirs plus lointains, pour 36 min */
  otherFGA_per36: number;
  /** Part des tirs proches contrés par Wembanyama, historique compris */
  blockVulnerabilityRate: number;
  /** Correction liée à l'historique du duel (1 = neutre) */
  h2hFactor: number;
  h2hBlocks: number;
}

export interface LeagueProfile extends Player {
  /** Sigle de l'équipe, ex. "ATL" */
  team: string;
  starter: boolean;
  gamesPlayed: number;
  partEstimee?: boolean;
  /** [O forfait / Q incertain, retour estimé, motif] */
  blessure?: ["O" | "Q", string, string];
}

export interface RosterEntry { id: string; pos: string; projectedMinutes: number; gamesPlayed: number; absent: boolean }
export interface MinutesModel { total: number; rotation: number; plafond: number; croissance: number; marge: number; memePoste: number }

export interface BlockModel {
  tauxProche: number;
  tauxLoin: number;
  fatigueSeuil: number;
  fatigueParMinute: number;
  fautes: number;
  /** Coefficient appliqué aux contres attendus (1 = sans effet) */
  calibration: number;
  plafond: number;
}

export interface NextGame {
  date: string; // ISO UTC
  opponent: string; // sigle, ex. "ATL"
  home: boolean;
  venue: string;
}

/** Ce que la page d'accueil affiche avant le chargement du fichier complet */
export interface Summary {
  total: number;
  games: number;
  record: number;
  streak: number;
  threes: number;
  milestones: Milestone[];
  /** De quoi afficher le prochain match sans attendre le fichier complet */
  ticket: Ticket;
}
export type Ticket = Pick<WembyData, "schedule" | "teams" | "wembanyama">;

export interface HeroImage { src: string; width: number; height: number; cutout: boolean }
export interface SiteConfig {
  /** Photo de l’accueil ; null si le fichier n’est pas fourni */
  hero: HeroImage | null;
  /** Lecteur YouTube dans le tiroir ; sinon simple lien */
  iframe: boolean;
  /** Lien vers le play-by-play NBA.com */
  nba: boolean;
  /** Modèle d'adresse des portraits, avec {id} (identifiant NBA) ou {slug} (chet-holmgren). Vide : initiales. */
  portraits: string;
  /** Page des mentions légales, après la langue, ex. "/legal" ; vide : pas de lien */
  legal: string;
}
