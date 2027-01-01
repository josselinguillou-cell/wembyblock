import { isLang } from "./i18n.ts";

/** Pages du site, dans l'ordre du menu. L'adresse est la même dans toutes les langues : /fr/stats, /en/stats… */
export const PAGES = ["stats", "players", "replay", "radar", "jobs"] as const;
export type PageId = (typeof PAGES)[number];
/** Partie de l'adresse qui suit la langue : "" (accueil), "stats", "legal"… */
export const pageOf = (pathname: string) => { const [, lang, ...rest] = pathname.split("/"); return isLang(lang) ? rest.join("/") : ""; };
export const isPage = (x: string): x is PageId => PAGES.includes(x as PageId);
/** Couleur de chaque page (logo « Fiesta » des Spurs) : menu, boutons et repères la reprennent par `--accent`. L'accueil et les pages annexes gardent la sarcelle. */
const ACCENTS: Record<string, string> = { players: "rose", replay: "orange", jobs: "rose", games: "orange" };
export const accentOf = (page: string) => ({ "--accent": `var(--color-${ACCENTS[page] ?? "teal"})` }) as Record<string, string>;
/** Anciennes adresses : les vues étaient des onglets de l'accueil. */
export const OLD_TABS: Record<string, string> = { saisons: "stats", joueurs: "players", intouchables: "players#untouchables", radar: "radar", terrain: "replay", jobs: "jobs" };
