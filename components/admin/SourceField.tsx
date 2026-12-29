"use client";
import { ExternalLink, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { videoId } from "@/lib/adminVideos";
import { isBilibili, type Region, siteOf, watchUrl } from "@/lib/videoSources";

type Info = { state: "ok" | "refused" | "missing" | "unknown"; title?: string; channel?: string; image?: string };
const PROBLEM = { refused: "Vidéo privée, ou intégration refusée par la chaîne : elle ne se lira pas sur le site.", missing: "Vidéo introuvable.", unknown: "Vérification impossible pour le moment : ouvrez la vidéo pour la contrôler." };

/** Miniature, titre et chaîne. Monté de nouveau à chaque identifiant (key). */
function Preview({ id }: { id: string }) {
  const [info, setInfo] = useState<Info | null>(null), [image, setImage] = useState(true), src = isBilibili(id) ? info?.image : `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
  useEffect(() => {
    const ac = new AbortController();
    fetch(`/api/admin/video-info?id=${id}`, { signal: ac.signal }).then((r) => r.json()).then((x) => setInfo(x.state ? x : { state: "unknown" })).catch(() => { if (!ac.signal.aborted) setInfo({ state: "unknown" }); });
    return () => ac.abort();
  }, [id]);
  return (
    <a href={watchUrl(id)} target="_blank" rel="noopener noreferrer" className="group mt-2 flex gap-3">
      <span className="grid aspect-video w-32 shrink-0 place-items-center overflow-hidden rounded-md border border-line bg-bg text-xs text-mut">
        {/* YouTube renvoie une image grise de 120 px quand la vidéo n'existe pas. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {image && src ? <img src={src} referrerPolicy="no-referrer" alt="" width={320} height={180} className="size-full object-cover" onLoad={(e) => { if (e.currentTarget.naturalWidth <= 120) setImage(false); }} onError={() => setImage(false)} /> : !info ? "" : isBilibili(id) ? "Bilibili" : "Pas d'image"}
      </span>
      <span className="min-w-0 text-xs leading-relaxed">
        {!info ? <span className="text-mut">Vérification…</span> : info.state === "ok" ? <><span className="line-clamp-2 text-ink group-hover:underline">{info.title}</span><span className="text-mut">{info.channel}</span></> : <span className={info.state === "unknown" ? "text-mut" : "text-rose"}>{PROBLEM[info.state]}</span>}
        <span className="mt-0.5 flex items-center gap-1 text-teal">Ouvrir sur {siteOf(id)}<ExternalLink size={12} aria-hidden="true" /></span>
      </span>
    </a>
  );
}

/** id : à préciser quand la même région figure plusieurs fois dans la page ; stale : avertissement, ou vide */
export function SourceField({ id: field = "source", region, name, value, stale, search, onChange }: { id?: string; region: Region; name: string; value: string; stale: string; search: { label: string; url: string; hint: string }; onChange: (v: string) => void }) {
  const id = videoId(value, region), bad = !!value.trim() && !id;
  return (
    <div className="rounded-lg border border-line p-3">
      <label htmlFor={`${field}-${region}`} className="flex items-baseline gap-2 text-sm"><b className="font-mono uppercase text-teal">{region}</b><span className="text-mut">{name}</span></label>
      <div className="mt-2 flex flex-wrap gap-2">
        <input id={`${field}-${region}`} className={`field num min-w-40 flex-1 ${bad ? "border-rose!" : ""}`} placeholder={region === "zh" ? "BV… ou adresse Bilibili" : "ID ou adresse YouTube"} spellCheck={false} autoComplete="off" value={value} aria-invalid={bad} onChange={(e) => onChange(videoId(e.target.value, region) ?? e.target.value)} />
        <a className="btn px-3! text-[13px]! whitespace-nowrap max-sm:flex-1" href={search.url} title={`Chercher sur ${search.label}. ${search.hint}`} aria-label={`Chercher sur ${search.label} (nouvel onglet)`} target="_blank" rel="noopener noreferrer"><Search size={15} aria-hidden="true" />{search.label}</a>
      </div>
      {bad && <p className="mt-1.5 text-xs text-rose">Aucun identifiant {region === "zh" ? "Bilibili ou YouTube" : "YouTube"} reconnu.</p>}
      {stale && <p className="mt-1.5 text-xs text-orange">{stale}</p>}
      {id && <Preview key={id} id={id} />}
    </div>
  );
}
