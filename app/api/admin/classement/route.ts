import type { NextRequest } from "next/server";
import { refuse, reply } from "@/lib/adminGuard";
import { FERME, protege } from "@/lib/classementReponses";
import { classement, estJeu, ouvert, retire } from "@/lib/classement";

/** Lecture étendue, pour la page privée */
export async function GET(request: NextRequest) {
  const non = refuse(request);
  if (non) return non;
  if (!ouvert()) return FERME();
  const jeu = request.nextUrl.searchParams.get("jeu") ?? "global";
  if (jeu !== "global" && !estJeu(jeu)) return reply({ erreur: "Jeu inconnu." }, 400);
  return protege(async () => reply(await classement(jeu, null, 500)));
}

/** Retire un joueur, et bloque son pseudo si demandé */
export async function DELETE(request: NextRequest) {
  const non = refuse(request);
  if (non) return non;
  if (!ouvert()) return FERME();
  const c = await request.json().catch(() => null);
  if (typeof c?.pseudo !== "string" || !c.pseudo || c.pseudo.length > 60) return reply({ erreur: "Pseudo illisible." }, 400);
  return protege(async () => reply({ retire: await retire(c.pseudo, c.bloque === true) }));
}
