import type { NextRequest } from "next/server";

/** Pays déduit de l'adresse IP par Vercel et langue du navigateur. Rien n'est enregistré ; l'adresse IP n'est ni lue ni renvoyée. */
export function GET(request: NextRequest) {
  const country = request.headers.get("x-vercel-ip-country"), language = request.headers.get("accept-language")?.split(",")[0].split(";")[0].trim();
  return Response.json({ country: /^[A-Z]{2}$/.test(country ?? "") ? country : null, language: language || null }, { headers: { "Cache-Control": "private, no-store" } });
}
