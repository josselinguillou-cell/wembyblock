import type fr from "../messages/fr.json";

export const LANGS = ["fr", "en", "es", "pt", "zh", "ja"] as const;
export type Lang = (typeof LANGS)[number];
/** Langue servie quand le navigateur ne demande aucune des langues du site */
export const DEFAULT_LANG: Lang = "en";
export const LANG_COOKIE = "langue";
export const LOCALE: Record<Lang, string> = { fr: "fr-FR", en: "en-US", es: "es-ES", pt: "pt-BR", zh: "zh-CN", ja: "ja-JP" };
export const LANG_NAME: Record<Lang, string> = { fr: "Français", en: "English", es: "Español", pt: "Português", zh: "简体中文", ja: "日本語" };
/** Balise des pages et des liens hreflang : le chinois du site est en caractères simplifiés */
export const TAG: Record<Lang, string> = { fr: "fr", en: "en", es: "es", pt: "pt", zh: "zh-Hans", ja: "ja" };
export const isLang = (x: unknown): x is Lang => LANGS.includes(x as Lang);

/** Première langue disponible dans un en-tête Accept-Language, selon les préférences du visiteur */
export function pickLang(header: string | null | undefined): Lang {
  const wanted = (header ?? "").split(",").map((part, i) => {
    const [tag, ...params] = part.trim().toLowerCase().split(";"), q = params.map((p) => /^\s*q=([\d.]+)/.exec(p)?.[1]).find(Boolean);
    return { lang: tag.split("-")[0], q: q === undefined ? 1 : Number(q), i };
  });
  return (wanted.filter((w) => w.q > 0 && isLang(w.lang)).sort((a, b) => b.q - a.q || a.i - b.i)[0]?.lang as Lang | undefined) ?? DEFAULT_LANG;
}

export type Messages = typeof fr;
type Leaves<T> = { [K in keyof T & string]: T[K] extends string ? K : `${K}.${Leaves<T[K]>}` }[keyof T & string];
export type Key = Leaves<Messages>;
export type Vars = Record<string, string | number>;

const METRE = 3.28084;

/**
 * Textes et formats d'une langue.
 * Les messages acceptent {nom} et {n, plural, one {# contre} other {# contres}} (syntaxe ICU).
 */
export function createI18n(lang: Lang, messages: Messages) {
  const L = LOCALE[lang], plural = new Intl.PluralRules(L), rank = new Intl.PluralRules("en-US", { type: "ordinal" });
  // Espace insécable simple : l'espace fine manque dans certaines polices.
  const clean = (s: string) => s.replace(/\u202f/g, "\u00a0");
  const num = (n: number, d = 0) => clean(n.toLocaleString(L, { minimumFractionDigits: d, maximumFractionDigits: d }));
  /** Pourcentage ; n va de 0 à 100 */
  const pct = (n: number, d = 0) => clean((n / 100).toLocaleString(L, { style: "percent", minimumFractionDigits: d, maximumFractionDigits: d }));

  const tr = (key: Key, vars: Vars = {}): string => {
    const text = key.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], messages);
    if (typeof text !== "string") return key;
    const show = (v: string | number) => (typeof v === "number" ? num(v) : v);
    return text
      .replace(/\{(\w+), plural, one \{([^}]*)\} other \{([^}]*)\}\}/g, (_, k, one, other) => (plural.select(Number(vars[k])) === "one" ? one : other).replace(/#/g, show(vars[k])))
      .replace(/\{(\w+)\}/g, (m, k) => (k in vars ? show(vars[k]) : m));
  };

  const day = (s: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) => new Date(`${s}T12:00:00Z`).toLocaleDateString(L, { ...o, timeZone: "UTC" });
  /** Instant affiché à l'heure du visiteur */
  const local = (t: string | number, o: Intl.DateTimeFormatOptions) => clean(new Date(t).toLocaleString(L, o));
  const ord = (n: number, beforeNoun = false) =>
    lang === "fr" ? (n === 1 ? "1er" : `${n}e`)
      : lang === "es" ? `${n}${beforeNoun && /(^|[^1])[13]$/.test(String(n)) ? ".er" : ".º"}`
        : lang === "pt" ? `${n}º`
        : lang !== "en" ? String(n) // en chinois et en japonais, le message porte la marque du rang
        : `${n}${{ one: "st", two: "nd", few: "rd", other: "th", zero: "th", many: "th" }[rank.select(n)]}`;

  return {
    lang, tr, num, pct, day, local, ord,
    longDay: (s: string) => day(s, { day: "numeric", month: "long", year: "numeric" }),
    /** Coup d'envoi, ex. « mer. 30 déc. à 02 h 00 » */
    kickoff: (t: number) => {
      const date = local(t, { weekday: "short", day: "numeric", month: "short" }), time = local(t, { hour: lang === "en" ? "numeric" : "2-digit", minute: "2-digit" });
      return lang === "fr" ? `${date} à ${time.replace(":", " h ")}` : lang === "zh" || lang === "ja" ? `${date} ${time}` : `${date}, ${time}`;
    },
    quarter: (q: number) => (q > 4 ? tr("common.overtime") : tr("common.quarter", { n: ord(q, true) })),
    quarterShort: (q: number) => (q > 4 ? tr("common.overtimeShort") : tr("common.quarterShort", { n: lang === "fr" ? ord(q) : String(q) })),
    /** Distance donnée en mètres ; en pieds pour l'anglais, unité du basket américain */
    dist: (m: number, d = 1) => (lang === "en" ? `${num(m * METRE, d)} ft` : `${num(m, d)} m`),
    pos: (p: string) => (messages.pos as Record<string, string>)[p] ?? p,
    /** Le fichier de données donne le motif en français ; un motif inconnu s'affiche tel quel. */
    injury: (s: string | null | undefined) => (messages.injury as Record<string, string>)[s ?? ""] ?? s ?? messages.injury["motif non précisé"],
  };
}
export type I18n = ReturnType<typeof createI18n>;
