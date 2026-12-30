import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { COOKIE_ETAT, COOKIE_JOUEUR, creeSession, estBloque, google, idDe, menage, ouvert, retourSur, SESSION_S } from "@/lib/classement";
import { FERME } from "@/lib/classementReponses";

/** Retour de Google : échange le code contre l'identifiant du compte, puis ouvre la session. L'adresse mail reçue n'est ni lue ni gardée. */
export async function GET(request: NextRequest) {
  const g = google();
  if (!g || !ouvert()) return FERME();
  const { nextUrl } = request, https = nextUrl.protocol === "https:" ? "; Secure" : "", [etat = "", preuve = "", ...r] = (request.cookies.get(COOKIE_ETAT)?.value ?? "").split(".");
  let retour = "";
  try { retour = decodeURIComponent(r.join(".")); } catch { /* cookie abîmé */ }
  const vers = (suite: string, cookie?: string) => {
    const [page, ancre] = retourSur(retour).split("#"), h = new Headers({ Location: `${page}?connexion=${suite}${ancre ? `#${ancre}` : ""}`, "Cache-Control": "no-store" });
    h.append("Set-Cookie", `${COOKIE_ETAT}=; Path=/api/classement/google; Max-Age=0; HttpOnly; SameSite=Lax${https}`);
    if (cookie) h.append("Set-Cookie", cookie);
    return new Response(null, { status: 302, headers: h });
  };
  const code = nextUrl.searchParams.get("code"), recu = Buffer.from(nextUrl.searchParams.get("state") ?? ""), attendu = Buffer.from(etat);
  if (!code || !etat || recu.length !== attendu.length || !timingSafeEqual(recu, attendu)) return vers("annulee");
  try {
    const rep = await fetch("https://oauth2.googleapis.com/token", { method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000), body: new URLSearchParams({ code, client_id: g.id, client_secret: g.cle, redirect_uri: `${nextUrl.protocol}//${request.headers.get("host")}${nextUrl.pathname}`, grant_type: "authorization_code", code_verifier: preuve }) });
    if (!rep.ok) throw new Error(`Google a répondu ${rep.status}`);
    // Reçu directement de Google en HTTPS : la signature n'a pas à être revérifiée, seulement le destinataire et la date.
    const { id_token } = (await rep.json()) as { id_token: string }, t = JSON.parse(Buffer.from(id_token.split(".")[1], "base64url").toString()) as { aud: string; iss: string; exp: number; sub: string };
    if (t.aud !== g.id || !["https://accounts.google.com", "accounts.google.com"].includes(t.iss) || t.exp * 1000 < Date.now() || typeof t.sub !== "string" || !t.sub) throw new Error("Jeton Google inattendu");
    const id = idDe(t.sub);
    if (await estBloque(id)) return vers("refusee");
    await menage();
    return vers("ok", `${COOKIE_JOUEUR}=${creeSession(id)}; Path=/; Max-Age=${SESSION_S}; HttpOnly; SameSite=Lax${https}`);
  } catch (e) {
    console.error("connexion Google", e);
    return vers("echec");
  }
}
