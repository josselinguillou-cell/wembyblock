import en from "@/messages/en.json";
import es from "@/messages/es.json";
import fr from "@/messages/fr.json";
import ja from "@/messages/ja.json";
import pt from "@/messages/pt.json";
import zh from "@/messages/zh.json";
import { createI18n, type Lang, LANGS, type Messages, TAG } from "./i18n";

/** Toutes les langues, côté serveur. Le navigateur ne reçoit que la sienne. */
export const MESSAGES: Record<Lang, Messages> = { fr, en, es, pt, zh, ja };
export const serverI18n = (lang: Lang) => createI18n(lang, MESSAGES[lang]);
export const langParams = () => LANGS.map((lang) => ({ lang }));
/** Balises hreflang d'une page ; l'adresse sans langue redirige selon le navigateur. */
export const languages = (page = "") => ({ ...Object.fromEntries(LANGS.map((l) => [TAG[l], `/${l}${page}`])), "x-default": page || "/" });
