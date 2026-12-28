import { NextResponse } from "next/server";

/**
 * Prochains matchs des Spurs. La clé reste sur le serveur et la réponse est partagée
 * entre les visiteurs pendant dix minutes : l'offre gratuite accepte 5 requêtes par minute.
 */
export async function GET() {
  const key = process.env.BDL_API_KEY;
  if (!key) return NextResponse.json({ error: "BDL_API_KEY absente" }, { status: 503 });

  // Date côté NBA : à 1 h du matin à Paris, le match de la soirée est encore daté de la veille.
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const url = `https://api.balldontlie.io/v1/games?team_ids[]=27&start_date=${today}&per_page=25`;
  try {
    const r = await fetch(url, {
      headers: { Authorization: key },
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const { data } = await r.json();
    return NextResponse.json({ data }, { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" } });
  } catch (e) {
    console.error("balldontlie", e);
    return NextResponse.json({ error: "API indisponible" }, { status: 502 });
  }
}

export const dynamic = "force-dynamic";
