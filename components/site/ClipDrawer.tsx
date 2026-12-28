"use client";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ExternalLink, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { COURT } from "@/lib/court";
import { day, fr, longDay, metres, ord, quarter, sn } from "@/lib/format";
import { clipAt, tone, victimRows } from "@/lib/stats";
import { type Drawer, useDash } from "./context";
import { EASE, KV, ShareButton, useModal } from "./ui";

const YT = "https://www.youtube-nocookie.com";
const safe = (u?: string | null) => (/^https:\/\/www\.(youtube|nba)\.com\//.test(u ?? "") ? u! : null);

export function ClipDrawer({ list, at, victim, onClose }: Drawer & { onClose: () => void }) {
  const { d, config } = useDash(), ref = useModal(), frame = useRef<HTMLIFrameElement>(null);
  const [i, setI] = useState(at), [auto, setAuto] = useState(true), [run, setRun] = useState(0), [ko, setKo] = useState(false);
  const e = list[i], c = e == null ? null : clipAt(d, e), v = victim == null ? null : d.victims[victim], r = victim == null ? null : victimRows(d)[victim];
  const id = /^[\w-]{11}$/.test(c?.youtubeId ?? "") ? c!.youtubeId! : null, timed = c?.startTime != null, start = c?.startTime ?? 0;
  const playable = useCallback((k: number) => { const x = list[k]; if (x == null) return false; const y = clipAt(d, x); return config.iframe && !!y.youtubeId && y.startTime != null; }, [list, d, config.iframe]);
  const chain = list.filter((_, k) => playable(k)).length > 1, player = config.iframe && id && !ko;
  const go = useCallback((k: number) => { setI(k); setKo(false); setRun(0); }, []);

  /* Messages du lecteur : fin du clip, ou lecture refusée */
  useEffect(() => {
    const f = (m: MessageEvent) => {
      if (m.origin !== YT || m.source !== frame.current?.contentWindow) return;
      let x; try { x = typeof m.data === "string" ? JSON.parse(m.data) : m.data; } catch { return; }
      if (x?.event === "onError") setKo(true);
      else if ((x?.info?.playerState === 0 || (x?.event === "onStateChange" && x.info === 0)) && auto && playable(i)) { const n = list.findIndex((_, k) => k > i && playable(k)); if (n > 0) go(n); }
    };
    addEventListener("message", f);
    return () => removeEventListener("message", f);
  }, [auto, go, i, list, playable]);

  const name = c?.n ? `${ord(c.n)} contre` : c ? `Contre sur ${c.victimName}` : v?.nom ?? "";
  const src = id && `${YT}/embed/${id}?${new URLSearchParams({ autoplay: "1", start: String(start), ...(timed && auto && chain ? { end: String(start + 14) } : {}), playsinline: "1", rel: "0", enablejsapi: "1", origin: typeof location === "undefined" ? "" : location.origin })}`;
  const link = (u: string | null, l: string, main = false) => u && <a className={`btn ${main ? "btn-on" : ""}`} href={u} target="_blank" rel="noopener noreferrer">{l}<ExternalLink size={15} aria-hidden="true" /></a>;
  return (
    <dialog ref={ref} aria-labelledby="fiche" className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent text-ink backdrop:bg-transparent" onCancel={(x) => { x.preventDefault(); onClose(); }}
      onKeyDown={(x) => { if ((x.target as Element).matches("input")) return; if (x.key === "ArrowRight" && i < list.length - 1) go(i + 1); if (x.key === "ArrowLeft" && i > 0) go(i - 1); }}>
      <motion.div className="absolute inset-0 bg-black/70" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
      <motion.aside className="absolute inset-y-0 right-0 w-full max-w-[480px] overflow-y-auto border-l border-line bg-card p-5" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.28, ease: EASE }}>
        <div className="flex items-start justify-between gap-4"><div><h2 id="fiche" className="text-2xl font-medium">{name}</h2>{c && <p className="note mt-1">{list.length > 1 && <><span className="num">{i + 1}</span> sur <span className="num">{list.length}</span>, </>}contre {d.teams[c.opponent]}, {longDay(c.date)}</p>}</div><button className="btn w-11 shrink-0 px-0" aria-label="Fermer" onClick={onClose}><X size={19} aria-hidden="true" /></button></div>
        {c ? (
          <>
            <div className={`mt-4 overflow-hidden rounded-lg border border-line bg-bg ${player ? "aspect-video" : ""}`}>
              {player ? <iframe key={`${i}-${run}`} ref={frame} title={name} src={src!} className="size-full" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" onLoad={() => frame.current?.contentWindow?.postMessage('{"event":"listening","id":1}', YT)} />
                : <svg viewBox="-252 -54 504 240" className="block w-full" aria-hidden="true"><path d={COURT} fill="none" stroke="#3B4555" strokeWidth="2" /><circle r="7.5" fill="none" stroke="#FF8200" strokeWidth="2.4" />{c.x != null && typeof e === "number" && <circle cx={c.x} cy={Math.min(c.y!, 176)} r="11" fill={tone(d, e)} stroke="#fff" strokeWidth="2" />}</svg>}
            </div>
            <p className="note mt-3">{ko ? "Cette vidéo ne peut pas être lue ici (pays ou intégration non autorisés)." : !id ? "Pas encore de vidéo associée à ce contre." : timed ? "" : "Résumé du match : l’instant du contre n’est pas encore repéré, la vidéo démarre au début."}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {player && <button className="btn btn-on" onClick={() => setRun(run + 1)}><RotateCcw size={16} aria-hidden="true" />{timed ? "Revoir (-5 s)" : "Revoir depuis le début"}</button>}
              {id && link(`https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ""}`, timed ? "Ouvrir le clip sur YouTube" : "Ouvrir le résumé sur YouTube", !player)}
              {link(safe(c.fallbackSearchUrl), "Chercher sur YouTube", !id)}
              {config.nba && link(safe(c.nbaPlayByPlayUrl), "Play-by-play NBA")}
            </div>
            {c.quarter && <div className="mt-5"><KV rows={[["Moment", `${quarter(c.quarter)}, ${c.clock}`], ["Tir", c.shotType === "3PT" ? "3 points" : "2 points"], ["Distance", c.x == null ? "non précisée" : `${fr(metres(c.x, c.y!), 1)} m du panier`]]} /></div>}
            {list.length > 1 && <div className="mt-3 grid grid-cols-2 gap-2"><button className="btn" disabled={i < 1} onClick={() => go(i - 1)}><ChevronLeft size={17} aria-hidden="true" />Précédent</button><button className="btn" disabled={i >= list.length - 1} onClick={() => go(i + 1)}>Suivant<ChevronRight size={17} aria-hidden="true" /></button></div>}
            {chain && <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-mut"><input type="checkbox" className="size-4.5 accent-teal" checked={auto} onChange={(x) => setAuto(x.target.checked)} />Lecture automatique du clip suivant</label>}
          </>
        ) : <p className="note mt-4">Le détail de ses contres n’est pas encore importé pour cette période.</p>}
        {v && r && (
          <section className="mt-6 border-t border-line pt-5"><h3 className="text-lg font-medium">{v.nom} face à Wemby</h3><p className="mt-2 mb-4 flex items-baseline gap-3"><span className="big text-5xl">{v.total}</span><span className="text-mut">{v.total > 1 ? "contres subis en carrière" : "contre subi en carrière"}</span></p>
            <KV rows={[...d.seasons.filter((s) => r.bySeason[s.annee]).map((s): [string, number] => [sn(s.annee), r.bySeason[s.annee]]), ...d.zones.map((z, k): [string, number] => [z, r.zones[k]]).filter((x) => x[1]), ...Object.entries(r.games).filter((x) => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 1).map(([g, n]): [string, string] => ["Pire soirée", `${n}, ${day(d.games[+g][0])}`])]} /><div className="mt-4"><ShareButton card={() => ({ type: "player", d, id: v.id })} /></div></section>
        )}
      </motion.aside>
    </dialog>
  );
}
