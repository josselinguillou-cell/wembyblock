import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Classement des mini-jeux : une note sur 1 000 par jeu, et un total sur 7 000.
 * parfait : paie d'une partie sans faute, qui vaut 1 000 ; duree : une partie plus courte (en secondes) est refusée.
 */
export const JEUX = {
  videur: { parfait: 362, duree: 20 },
  caissier: { parfait: 356, duree: 20 },
  magasinier: { parfait: 318, duree: 20 },
  depanneur: { parfait: 200, duree: 20 },
  livreur: { parfait: 218, duree: 20 },
  astronaute: { parfait: 264, duree: 15 },
  menuisier: { parfait: 225, duree: 20 },
} as const;
export type Jeu = keyof typeof JEUX;
export const estJeu = (j: unknown): j is Jeu => typeof j === "string" && Object.hasOwn(JEUX, j);
/** Une paie au-delà est impossible, même avec les primes de vitesse. */
const MARGE = 1.3, VALIDITE_S = 3600;

export const noteDe = (jeu: Jeu, net: number) => Math.max(0, Math.min(1000, Math.round((net / JEUX[jeu].parfait) * 1000)));
export const netPossible = (jeu: Jeu, net: unknown): net is number => typeof net === "number" && Number.isFinite(net) && net > -2000 && net <= JEUX[jeu].parfait * MARGE;

/* ---- Pseudos ---- */
const GROSSIERS = ["connard", "connasse", "salope", "putain", "encule", "enfoire", "batard", "bougnoul", "negro", "negre", "nigger", "nigga", "faggot", "fuck", "cunt", "bitch", "whore", "slut", "hitler", "nazi", "youpin", "tapette", "tafiole", "pedophil", "viol", "rapist", "penis", "vagin", "chatte", "couille", "bite69", "merde", "puta", "mierda", "maricon", "caralho", "porn"];
const EXACTS = ["con", "pute", "pd", "bite", "cul", "sexe", "ass", "sex", "kkk", "shit", "dick", "cock", "rape", "admin", "wemby", "wembanyama", "victorwemby", "vwembanyama", "nba", "spurs", "officiel", "official", "moderateur"];
const RESERVES = ["wembyblock", "victorwembanyama", "administrateur"];
const CHIFFRES: Record<string, string> = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t" };

/** Clé d'un pseudo : « Éric-92 » et « eric 92 » désignent le même joueur. */
export const cleDe = (pseudo: string) => pseudo.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[ _-]/g, "");
export function lirePseudo(brut: unknown): { pseudo: string } | { erreur: string } {
  if (typeof brut !== "string" || brut.length > 60) return { erreur: "Pseudo illisible." };
  const pseudo = brut.normalize("NFC").trim().replace(/\s+/g, " "), n = [...pseudo].length;
  if (n < 3 || n > 12) return { erreur: "Le pseudo doit compter de 3 à 12 caractères." };
  if (!/^[\p{L}\p{N}](?:[\p{L}\p{M}\p{N} _-]*[\p{L}\p{M}\p{N}])?$/u.test(pseudo)) return { erreur: "Lettres, chiffres, espace et tirets seulement." };
  const cle = cleDe(pseudo), mots = [cle, cle.replace(/[013457]/g, (c) => CHIFFRES[c])];
  if (cle.length < 2) return { erreur: "Le pseudo doit compter de 3 à 12 caractères." };
  if (mots.some((m) => EXACTS.includes(m) || [...GROSSIERS, ...RESERVES].some((g) => m.includes(g)))) return { erreur: "Ce pseudo n’est pas possible. Essayez-en un autre." };
  return { pseudo };
}

/* ---- Base : Redis d'Upstash, relié au projet dans Vercel ---- */
type Commande = (string | number)[];
/** Les aperçus et la version en ligne partagent la base, mais pas les scores : la clé est toujours le premier argument. */
const PREFIXE = process.env.VERCEL_ENV === "production" ? "" : "essai:";
/** Vercel peut ajouter un préfixe choisi à l'installation (SCORES_KV_REST_API_URL) : on accepte le nom exact, puis la même fin de nom. */
const reglage = (nom: string) => process.env[nom] || process.env[Object.keys(process.env).find((k) => k.endsWith(`_${nom}`) && process.env[k]) ?? ""];
const base = () => { const url = reglage("KV_REST_API_URL") ?? reglage("REST_API_URL"), jeton = reglage("KV_REST_API_TOKEN") ?? reglage("REST_API_TOKEN"); return url && jeton ? { url, jeton } : null; };
async function redis<T extends unknown[]>(...commandes: Commande[]): Promise<T> {
  const b = base();
  if (!b) throw new Error("Base des scores absente");
  const r = await fetch(`${b.url}/pipeline`, { method: "POST", headers: { Authorization: `Bearer ${b.jeton}`, "Content-Type": "application/json" }, body: JSON.stringify(commandes.map(([nom, cle, ...reste]) => [nom, PREFIXE + cle, ...reste])), cache: "no-store", signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error(`Base des scores : ${r.status}`);
  return ((await r.json()) as { result?: unknown; error?: string }[]).map((x) => { if (x.error) throw new Error(x.error); return x.result; }) as T;
}
const secret = () => createHash("sha256").update(`wembyblock classement ${base()?.jeton}`).digest();
const signe = (s: string) => createHmac("sha256", secret()).update(s).digest("base64url");
const empreinte = (s: string) => createHash("sha256").update(s).digest("base64url");
const egal = (a: string, b: string) => timingSafeEqual(Buffer.from(empreinte(a)), Buffer.from(empreinte(b)));

/** Vrai s'il y a trop de demandes. L'adresse n'est gardée que sous forme d'empreinte, une minute ou une heure. */
export async function trop(ip: string, quoi: string, max: number, duree = 60) {
  const k = `cl:lim:${quoi}:${signe(`${ip}|${Math.floor(Date.now() / 1000 / duree)}`).slice(0, 16)}`;
  const [n] = await redis<[number]>(["INCR", k], ["EXPIRE", k, duree]);
  return n > max;
}

/* ---- Jeton de partie : prouve l'heure de départ, ne sert qu'une fois ---- */
export function ouvrePartie(jeu: Jeu, maintenant = Date.now()) {
  const corps = `${jeu}.${Math.floor(maintenant / 1000)}.${randomBytes(9).toString("base64url")}`;
  return `${corps}.${signe(corps)}`;
}
export function litPartie(jeton: unknown, jeu: Jeu, maintenant = Date.now()): string | null {
  const m = typeof jeton === "string" ? /^(([a-z]+)\.(\d{1,12})\.([\w-]{12}))\.([\w-]{43})$/.exec(jeton) : null;
  if (!m || m[2] !== jeu || !egal(m[5], signe(m[1]))) return null;
  const age = maintenant / 1000 - Number(m[3]);
  return age >= JEUX[jeu].duree && age <= VALIDITE_S ? m[4] : null;
}

/* ---- Comptes : connexion Google. Seule une empreinte de l'identifiant Google est gardée, jamais l'adresse mail ni le nom. ---- */
export const COOKIE_JOUEUR = "wb_joueur", COOKIE_ETAT = "wb_google", SESSION_S = 180 * 86_400;
/** trim : un copier-coller dans Vercel peut ajouter une espace. */
export const google = () => { const id = process.env.GOOGLE_CLIENT_ID?.trim(), cle = process.env.GOOGLE_CLIENT_SECRET?.trim(); return id && cle ? { id, cle } : null; };
/** En ligne, le classement reste fermé tant que CLASSEMENT=1 n'est pas posé : mentions légales et accès Google publics d'abord. */
export const ouvert = () => (process.env.VERCEL_ENV !== "production" || process.env.CLASSEMENT === "1") && base() !== null && google() !== null;
export const idDe = (sub: string) => empreinte(`google|${sub}`).slice(0, 22);
export function creeSession(id: string, maintenant = Date.now()) {
  const corps = `${id}.${Math.floor(maintenant / 1000) + SESSION_S}`;
  return `${corps}.${signe(`session.${corps}`)}`;
}
export function litSession(cookie: string | undefined, maintenant = Date.now()): string | null {
  const m = /^(([\w-]{22})\.(\d{1,12}))\.([\w-]{43})$/.exec(cookie ?? "");
  return m && egal(m[4], signe(`session.${m[1]}`)) && Number(m[3]) > maintenant / 1000 ? m[2] : null;
}
/** Seules les pages des jeux peuvent recevoir le joueur après la connexion. */
export const retourSur = (r: unknown) => (typeof r === "string" && /^\/jeux\/[a-z]+\.html(#[a-z]+)?$/.test(r) ? r : "/jeux/classement.html");
export async function pseudoDe(id: string) { return (await redis<[string | null]>(["HGET", "cl:joueurs", id]))[0]; }
/** Choisit ou change le pseudo d'un compte. false : déjà pris par un autre. */
export async function choisit(id: string, pseudo: string): Promise<boolean> {
  const k = cleDe(pseudo), [libre, avant] = await redis<[number, string | null]>(["HSETNX", "cl:noms", k, id], ["HGET", "cl:joueurs", id]);
  if (!libre && (await redis<[string | null]>(["HGET", "cl:noms", k]))[0] !== id) return false;
  await redis(["HSET", "cl:joueurs", id, pseudo], ["ZADD", "cl:vus", Math.floor(Date.now() / 1000), id], ...(avant && cleDe(avant) !== k ? [["HDEL", "cl:noms", cleDe(avant)]] : []));
  return true;
}

/* ---- Scores ---- */
/** À note égale, le premier arrivé passe devant : la partie décimale baisse avec le temps. */
const rangement = (note: number) => note + 1 - Date.now() / 1000 / 1e10;
const Z = (j: Jeu | "global") => `cl:z:${j}`;

/** rang vaut 0 tant que le joueur n'a aucune note dans ce classement. */
export interface Resultat { note: number; meilleure: number; record: boolean; rang: number; total: number; global: number; rangGlobal: number; totalGlobal: number }
/** Appelé à la fin de chaque partie. Le classement ne change que si la note bat la précédente. null : partie déjà comptée. */
export async function enregistre(jeu: Jeu, net: number, partie: string, id: string): Promise<Resultat | null> {
  const note = noteDe(jeu, net), notes = `cl:notes:${id}`;
  const [libre] = await redis<[string | null]>(["SET", `cl:partie:${partie}`, 1, "NX", "EX", VALIDITE_S]);
  if (!libre) return null;
  const [avant] = await redis<[string | null]>(["HGET", notes, jeu], ["ZADD", "cl:vus", Math.floor(Date.now() / 1000), id]), record = note > Number(avant ?? 0); // une note de 0 n'entre pas au classement
  if (record) {
    const [, toutes] = await redis<[number, string[]]>(["HSET", notes, jeu, note], ["HVALS", notes]);
    await redis(["ZADD", Z(jeu), rangement(note), id], ["ZADD", Z("global"), rangement(toutes.reduce((s, n) => s + Number(n), 0)), id]);
  }
  const [r, t, rg, tg, g] = await redis<[number | null, number, number | null, number, string | null]>(["ZREVRANK", Z(jeu), id], ["ZCARD", Z(jeu)], ["ZREVRANK", Z("global"), id], ["ZCARD", Z("global")], ["ZSCORE", Z("global"), id]);
  return { note, meilleure: record ? note : Number(avant), record, rang: r === null ? 0 : r + 1, total: t, global: Math.floor(Number(g ?? 0)), rangGlobal: rg === null ? 0 : rg + 1, totalGlobal: tg };
}

export interface Ligne { rang: number; pseudo: string; note: number; moi?: boolean }
export async function classement(quoi: Jeu | "global", id: string | null, combien = 50): Promise<{ lignes: Ligne[]; total: number; moi: Ligne | null }> {
  const qui = id ?? "-", [brut, total, rang, score] = await redis<[string[], number, number | null, string | null]>(["ZREVRANGE", Z(quoi), 0, combien - 1, "WITHSCORES"], ["ZCARD", Z(quoi)], ["ZREVRANK", Z(quoi), qui], ["ZSCORE", Z(quoi), qui]);
  const ids = brut.filter((_, i) => i % 2 === 0), [noms] = await redis<[(string | null)[]]>(["HMGET", "cl:joueurs", ...ids, qui]);
  return {
    lignes: ids.map((x, i) => ({ rang: i + 1, pseudo: noms[i] ?? "?", note: Math.floor(Number(brut[i * 2 + 1])), ...(x === id ? { moi: true } : {}) })), total,
    moi: rang === null || score === null ? null : { rang: rang + 1, pseudo: noms.at(-1) ?? "?", note: Math.floor(Number(score)), moi: true },
  };
}

/** Efface un compte et ses notes. bloque : le pseudo et le compte ne pourront plus revenir. */
export async function efface(id: string, bloque = false) {
  const pseudo = await pseudoDe(id), k = pseudo && cleDe(pseudo);
  await redis(["HDEL", "cl:joueurs", id], ["DEL", `cl:notes:${id}`], ["ZREM", "cl:vus", id], ...(["global", ...Object.keys(JEUX)] as (Jeu | "global")[]).map((j) => ["ZREM", Z(j), id]), ...(k ? [bloque ? ["HSET", "cl:noms", k, "-"] : ["HDEL", "cl:noms", k]] : []), ...(bloque ? [["SADD", "cl:bloques", id]] : []));
}
export async function retire(pseudo: string, bloque: boolean) {
  const [id] = await redis<[string | null]>(["HGET", "cl:noms", cleDe(pseudo)]);
  if (!id || id === "-") return false;
  await efface(id, bloque);
  return true;
}
export async function estBloque(id: string) { return (await redis<[number]>(["SISMEMBER", "cl:bloques", id]))[0] === 1; }
/** Deux ans sans partie ni connexion : le compte s'efface. Fait par petits lots, à l'occasion d'une connexion. */
export async function menage(maintenant = Date.now()) {
  const [vieux] = await redis<[string[]]>(["ZRANGEBYSCORE", "cl:vus", "-inf", Math.floor(maintenant / 1000) - 2 * 365 * 86_400, "LIMIT", 0, 10]);
  for (const id of vieux) await efface(id);
}
