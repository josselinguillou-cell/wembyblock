import type { NextRequest } from "next/server";
import { adminPassword, SESSION_COOKIE, validSession } from "./adminAuth";

export const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });

/** La demande vient-elle d'une page du site ? S'ajoute à SameSite=Strict contre les formulaires piégés. */
export function sameOrigin(request: NextRequest) {
  try {
    return new URL(request.headers.get("origin") ?? "").host === request.headers.get("host");
  } catch {
    return false;
  }
}

/** Réponse d'erreur, ou null si la session est valable */
export function refuse(request: NextRequest) {
  if (request.method !== "GET" && !sameOrigin(request)) return reply({ error: "Origine refusée." }, 403);
  if (!validSession(request.cookies.get(SESSION_COOKIE)?.value, adminPassword())) return reply({ error: "Session expirée. Reconnectez-vous." }, 401);
  return null;
}
