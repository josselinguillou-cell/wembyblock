import { useSyncExternalStore } from "react";

/**
 * Accord du visiteur pour la publicité. Rien ne se charge sans « oui » ; ne pas répondre vaut « non ».
 * NEXT_PUBLIC_ADS=1 affiche la question. Sans publicité sur le site, elle n'a pas lieu d'être posée.
 */
export const ADS = process.env.NEXT_PUBLIC_ADS === "1" || process.env.NEXT_PUBLIC_ADS_PREVIEW === "1";
/** Aperçu sans régie : l'emplacement montre un cadre d'essai */
export const ADS_PREVIEW = process.env.NEXT_PUBLIC_ADS_PREVIEW === "1";
/** Le choix vaut six mois, accord comme refus. Augmenter VERSION si les partenaires changent : la question est reposée. */
export const KEY = "wb_ads", VERSION = 1, DURATION = 182 * 86_400_000;
export type Choice = "yes" | "no" | "none";

export function parseChoice(raw: string | null, now = Date.now()): Choice {
  try {
    const c = JSON.parse(raw ?? "null") as { v?: number; ok?: unknown; at?: number } | null;
    return c && c.v === VERSION && typeof c.ok === "boolean" && typeof c.at === "number" && c.at <= now && now - c.at < DURATION ? (c.ok ? "yes" : "no") : "none";
  } catch {
    return "none";
  }
}

const listeners = new Set<() => void>();
/** Gardé aussi en mémoire : un navigateur qui refuse le stockage ne doit pas reposer la question à chaque page. */
let memory: string | null = null, asked = false;
const raw = () => { try { return localStorage.getItem(KEY) ?? memory; } catch { return memory; } };
const tell = () => listeners.forEach((f) => f());
const subscribe = (f: () => void) => {
  listeners.add(f);
  addEventListener("storage", f);
  return () => { listeners.delete(f); removeEventListener("storage", f); };
};

export function choose(ok: boolean) {
  const before = parseChoice(raw());
  memory = JSON.stringify({ v: VERSION, ok, at: Date.now() });
  try { localStorage.setItem(KEY, memory); } catch { /* stockage refusé */ }
  asked = false;
  tell();
  // Un script publicitaire déjà lancé ne s'arrête qu'en rechargeant la page.
  if (!ok && before === "yes") location.reload();
}
/** Rouvre la question depuis le pied de page */
export function askAgain() { asked = true; tell(); }

/** « wait » côté serveur : ni bandeau ni publicité avant de connaître la réponse */
export const useChoice = (): Choice | "wait" => useSyncExternalStore(subscribe, () => parseChoice(raw()), () => "wait");
export const useAsked = () => useSyncExternalStore(subscribe, () => asked, () => false);
