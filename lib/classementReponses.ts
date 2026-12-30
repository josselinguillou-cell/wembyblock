import type { NextRequest } from "next/server";
import { reply } from "./adminGuard";
import { COOKIE_JOUEUR, litSession } from "./classement";

export const FERME = () => reply({ erreur: "Le classement n’est pas ouvert pour le moment.", ferme: true }, 503);
export const adresse = (request: NextRequest) => request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
export const joueurDe = (request: NextRequest) => litSession(request.cookies.get(COOKIE_JOUEUR)?.value);
/** Une base injoignable ferme le classement sans casser le jeu. */
export async function protege(f: () => Promise<Response>) {
  try {
    return await f();
  } catch (e) {
    console.error("classement", e);
    return FERME();
  }
}
