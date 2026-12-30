import type { NextRequest } from "next/server";
import { reply, sameOrigin } from "@/lib/adminGuard";
import { FERME } from "@/lib/classementReponses";
import { estJeu, ouvert, ouvrePartie } from "@/lib/classement";

/** Début de partie : un jeton signé avec l'heure, à rendre avec le score */
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return reply({ erreur: "Origine refusée." }, 403);
  if (!ouvert()) return FERME();
  const jeu = (await request.json().catch(() => null))?.jeu;
  return estJeu(jeu) ? reply({ jeton: ouvrePartie(jeu) }) : reply({ erreur: "Jeu inconnu." }, 400);
}
