import type { NextRequest } from "next/server";
import { reply, sameOrigin } from "@/lib/adminGuard";
import { choisit, COOKIE_JOUEUR, efface, estBloque, lirePseudo, ouvert, trop } from "@/lib/classement";
import { adresse, FERME, joueurDe, protege } from "@/lib/classementReponses";

const DEHORS = `${COOKIE_JOUEUR}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`;
const sortie = () => { const r = reply({ ok: true }); r.headers.append("Set-Cookie", DEHORS); return r; };

/** Choisir ou changer son pseudo */
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return reply({ erreur: "Origine refusée." }, 403);
  if (!ouvert()) return FERME();
  const id = joueurDe(request);
  if (!id) return reply({ erreur: "Connectez-vous d’abord." }, 401);
  const c = await request.json().catch(() => null), lu = lirePseudo(c?.pseudo);
  if ("erreur" in lu) return reply(lu, 400);
  if (c.age !== true) return reply({ erreur: "Le classement est réservé aux joueurs de 15 ans et plus." }, 400);
  return protege(async () => {
    if (await trop(adresse(request), "pseudo", 40, 3600)) return reply({ erreur: "Trop d’essais. Réessayez dans une heure." }, 429);
    if (await estBloque(id)) return reply({ erreur: "Ce compte n’a plus accès au classement." }, 403);
    return (await choisit(id, lu.pseudo)) ? reply({ pseudo: lu.pseudo }) : reply({ erreur: "Ce pseudo est déjà pris. Essayez-en un autre." }, 409);
  });
}

/** ?tout=1 : supprime le compte et ses notes. Sinon, déconnecte seulement cet appareil. */
export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) return reply({ erreur: "Origine refusée." }, 403);
  const id = joueurDe(request);
  if (request.nextUrl.searchParams.get("tout") !== "1" || !id) return sortie();
  if (!ouvert()) return FERME();
  return protege(async () => { await efface(id); return sortie(); });
}
