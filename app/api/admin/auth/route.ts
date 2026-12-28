import type { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { adminPassword, clearFailures, createSession, MIN_PASSWORD, recordFailure, samePassword, SESSION_COOKIE, SESSION_S, tooMany } from "@/lib/adminAuth";
import { reply, sameOrigin } from "@/lib/adminGuard";

const cookie = (request: NextRequest) => ({ httpOnly: true, sameSite: "strict" as const, path: "/", secure: !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(request.headers.get("host") ?? "") });

/** Connexion */
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return reply({ error: "Origine refusée." }, 403);
  const expected = adminPassword();
  if (!expected) return reply({ error: `ADMIN_PASSWORD manque sur le serveur, ou compte moins de ${MIN_PASSWORD} caractères.` }, 503);
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (tooMany(ip)) return reply({ error: "Trop d'essais. Réessayez dans 15 minutes." }, 429);
  const given = (await request.json().catch(() => null))?.password;
  if (typeof given !== "string" || given.length > 500 || !samePassword(given, expected)) {
    recordFailure(ip);
    await new Promise((r) => setTimeout(r, 600));
    return reply({ error: "Mot de passe incorrect." }, 401);
  }
  clearFailures(ip);
  (await cookies()).set(SESSION_COOKIE, createSession(expected), { ...cookie(request), maxAge: SESSION_S });
  return reply({ ok: true });
}

/** Déconnexion */
export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) return reply({ error: "Origine refusée." }, 403);
  (await cookies()).set(SESSION_COOKIE, "", { ...cookie(request), maxAge: 0 });
  return reply({ ok: true });
}
