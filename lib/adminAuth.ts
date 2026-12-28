import { createHash, createHmac, scryptSync, timingSafeEqual } from "node:crypto";

/** Session de /admin-videos : une date d'expiration signée, sans rien garder sur le serveur. Changer ADMIN_PASSWORD ferme toutes les sessions. */
export const SESSION_COOKIE = "admin_session";
export const SESSION_S = 12 * 3600;
export const MIN_PASSWORD = 12;

/** Mot de passe configuré, ou null s'il manque ou s'il est trop court pour résister aux essais répétés */
export const adminPassword = () => { const p = process.env.ADMIN_PASSWORD ?? ""; return p.length >= MIN_PASSWORD ? p : null; };

const digest = (s: string) => createHash("sha256").update(s).digest();
export const samePassword = (given: string, expected: string) => timingSafeEqual(digest(given), digest(expected));

let cached: { password: string; key: Buffer } | undefined;
/** Clé dérivée lentement : une session volée ne permet pas de retrouver le mot de passe. */
const signingKey = (password: string) => (cached?.password === password ? cached : (cached = { password, key: scryptSync(password, "wembyblock admin session", 32) })).key;
const sign = (exp: string, password: string) => createHmac("sha256", signingKey(password)).update(exp).digest("base64url");

export function createSession(password: string, now = Date.now()) {
  const exp = String(Math.floor(now / 1000) + SESSION_S);
  return `${exp}.${sign(exp, password)}`;
}
export function validSession(token: string | undefined, password: string | null, now = Date.now()) {
  const [, exp, mac] = /^(\d{1,12})\.([\w-]{43})$/.exec(token ?? "") ?? [];
  if (!password || !exp || Number(exp) * 1000 <= now) return false;
  return timingSafeEqual(Buffer.from(mac), Buffer.from(sign(exp, password)));
}

/** Essais ratés, par adresse. Compteur propre à chaque instance du serveur : il freine, le mot de passe long protège. */
const TRIES = 5, WINDOW_MS = 15 * 60_000, failures = new Map<string, { n: number; until: number }>();
export function tooMany(ip: string, now = Date.now()) {
  const f = failures.get(ip);
  return !!f && f.until > now && f.n >= TRIES;
}
export function recordFailure(ip: string, now = Date.now()) {
  if (failures.size > 5000) for (const [k, f] of failures) if (f.until <= now) failures.delete(k);
  const f = failures.get(ip);
  if (f && f.until > now) f.n++;
  else failures.set(ip, { n: 1, until: now + WINDOW_MS });
}
export const clearFailures = (ip: string) => failures.delete(ip);
