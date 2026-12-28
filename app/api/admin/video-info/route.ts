import type { NextRequest } from "next/server";
import { refuse, reply } from "@/lib/adminGuard";
import { isBilibili } from "@/lib/videoSources";

/** Miniature comprise : Bilibili ne la déduit pas de l'identifiant. */
async function bilibili(id: string) {
  const r = await fetch(`https://api.bilibili.com/x/web-interface/view?bvid=${id}`, { cache: "no-store", signal: AbortSignal.timeout(6000) }), x = r.ok ? await r.json().catch(() => null) : null;
  if (x?.code === 0) return reply({ state: "ok", title: x.data.title, channel: x.data.owner?.name, image: String(x.data.pic ?? "").replace(/^http:/, "https:") });
  return reply({ state: x?.code === -404 || x?.code === 62002 ? "missing" : "unknown" });
}

/** Titre et chaîne d'une vidéo, par le service oEmbed de YouTube. Il refuse les vidéos privées ou interdites d'intégration. */
export async function GET(request: NextRequest) {
  const no = refuse(request);
  if (no) return no;
  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (isBilibili(id)) return bilibili(id).catch(() => reply({ state: "unknown" }));
  if (!/^[\w-]{11}$/.test(id)) return reply({ error: "Identifiant invalide." }, 400);
  try {
    const r = await fetch(`https://www.youtube.com/oembed?${new URLSearchParams({ format: "json", url: `https://www.youtube.com/watch?v=${id}` })}`, { cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (r.ok) { const { title, author_name } = await r.json(); return reply({ state: "ok", title, channel: author_name }); }
    return reply({ state: r.status === 401 || r.status === 403 ? "refused" : r.status === 400 || r.status === 404 ? "missing" : "unknown" });
  } catch {
    return reply({ state: "unknown" });
  }
}
