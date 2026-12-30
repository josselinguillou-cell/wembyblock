import { createHash, randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { COOKIE_ETAT, google, ouvert, retourSur } from "@/lib/classement";
import { FERME } from "@/lib/classementReponses";

/** Envoie le joueur chez Google. L'état et la preuve (PKCE) restent dans un cookie de dix minutes. */
export function GET(request: NextRequest) {
  const g = google();
  if (!g || !ouvert()) return FERME();
  const etat = randomBytes(18).toString("base64url"), preuve = randomBytes(32).toString("base64url"), retour = retourSur(request.nextUrl.searchParams.get("retour"));
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({ client_id: g.id, redirect_uri: `${origine(request)}/api/classement/google/retour`, response_type: "code", scope: "openid email", state: etat, code_challenge: createHash("sha256").update(preuve).digest("base64url"), code_challenge_method: "S256", prompt: "select_account" }).toString();
  const h = new Headers({ Location: url.href, "Cache-Control": "no-store" });
  h.append("Set-Cookie", `${COOKIE_ETAT}=${etat}.${preuve}.${encodeURIComponent(retour)}; Path=/api/classement/google; Max-Age=600; HttpOnly; SameSite=Lax${request.nextUrl.protocol === "https:" ? "; Secure" : ""}`);
  return new Response(null, { status: 302, headers: h });
}
const origine = (request: NextRequest) => `${request.nextUrl.protocol}//${request.headers.get("host")}`;
