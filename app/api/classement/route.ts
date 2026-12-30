import type { NextRequest } from "next/server";
import { reply, sameOrigin } from "@/lib/adminGuard";
import { classement, enregistre, estJeu, litPartie, netPossible, ouvert, pseudoDe, trop } from "@/lib/classement";
import { adresse, FERME, joueurDe, protege } from "@/lib/classementReponses";

/** Les cinquante premiers, la ligne du joueur et l'état de son compte */
export async function GET(request: NextRequest) {
  if (!ouvert()) return FERME();
  const jeu = request.nextUrl.searchParams.get("jeu") ?? "global", id = joueurDe(request);
  if (jeu !== "global" && !estJeu(jeu)) return reply({ erreur: "Jeu inconnu." }, 400);
  return protege(async () => {
    const [c, pseudo] = await Promise.all([classement(jeu, id), id ? pseudoDe(id) : null]);
    return reply({ ...c, connecte: id !== null, pseudo });
  });
}

/** Fin de partie, envoyée toute seule par le jeu */
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return reply({ erreur: "Origine refusée." }, 403);
  if (!ouvert()) return FERME();
  const id = joueurDe(request);
  if (!id) return reply({ erreur: "Connectez-vous pour enregistrer vos scores." }, 401);
  const c = await request.json().catch(() => null), jeu = c?.jeu;
  if (!estJeu(jeu)) return reply({ erreur: "Jeu inconnu." }, 400);
  if (!netPossible(jeu, c.net)) return reply({ erreur: "Score impossible." }, 400);
  const partie = litPartie(c.jeton, jeu);
  if (!partie) return reply({ erreur: "Partie trop courte ou trop ancienne pour être enregistrée." }, 400);
  return protege(async () => {
    if (await trop(adresse(request), "score", 30)) return reply({ erreur: "Trop d’envois. Attendez une minute." }, 429);
    if (!(await pseudoDe(id))) return reply({ erreur: "Choisissez d’abord un pseudo." }, 401);
    const r = await enregistre(jeu, c.net, partie, id);
    return r ? reply(r) : reply({ erreur: "Cette partie est déjà enregistrée." }, 409);
  });
}
