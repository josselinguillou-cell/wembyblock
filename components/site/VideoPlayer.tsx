"use client";
import { ExternalLink, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { LOCALE } from "@/lib/i18n";
import { isBilibili, type Region, REGIONS, siteOf, type VideoSource, watchUrl } from "@/lib/videoSources";
import { useI18n } from "./i18n";

const YT = "https://www.youtube-nocookie.com";
/** Sans aucun signe du lecteur après ce délai, YouTube est considéré comme inaccessible (réseau filtré, pays). */
const SILENCE_MS = 12_000;

export const ExtLink = ({ href, main, children }: { href: string; main?: boolean; children: string }) => (
  <a className={`btn ${main ? "btn-on" : ""}`} href={href} target="_blank" rel="noopener noreferrer">{children}<ExternalLink size={15} aria-hidden="true" /></a>
);

/** Sélecteur « Flux » : tous les flux */
export function Streams({ all, now, refused = [], lost, onPick }: { all: VideoSource[]; now: VideoSource | null; refused?: string[]; lost?: boolean; onPick: (s: VideoSource) => void }) {
  const { tr } = useI18n();
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-1 text-xs text-mut" role="group" aria-label={tr("clip.sources")}>
      <span className="mr-1">{tr("clip.source")}</span>
      {REGIONS.map((r) => {
        // La région en cours montre la vidéo lue ; les autres, leur première vidéo encore lisible, celle du contre d'abord.
        const own = all.filter((x) => x.region === r), s = now?.region === r ? now : own.find((x) => !refused.includes(x.youtubeId)) ?? own[0], on = !!s && s.region === now?.region, no = !!s && refused.includes(s.youtubeId);
        return <button key={r} disabled={!s} aria-pressed={on} title={s ? [s.channel, no && tr("clip.refused")].filter(Boolean).join(" · ") : tr("clip.noStream")} onClick={() => { if (s && (!on || lost)) onPick(s); }}
          className={`min-h-8 min-w-9 rounded-md border px-1.5 font-medium uppercase transition-colors duration-200 disabled:cursor-default disabled:border-transparent disabled:opacity-40 ${on ? "border-teal text-ink" : "border-line enabled:hover:border-dim enabled:hover:text-ink"} ${no ? "line-through" : ""}`}>{r}</button>;
      })}
      {now?.channel && <span className="ml-1.5 truncate">{now.channel}</span>}
    </div>
  );
}

/**
 * Lecteur YouTube (Bilibili pour zh) avec bascule : à la moindre erreur (100 : retirée, 101 et 150 : pays ou intégration refusés…),
 * la source suivante démarre et l'écran d'erreur de YouTube reste caché. Le sélecteur « Flux » montre tous les flux.
 */
export function VideoPlayer({ sources, all, title, short, onEnd, searchUrl, nbaUrl, onPick, recap, order }: { /** Flux lisibles dans le pays du visiteur */ order: Region[]; /** Résumé d'un match : aucun contre à repérer */ recap?: boolean; sources: VideoSource[]; all: VideoSource[]; onPick: (r: Region) => void; title: string; short: boolean; onEnd: () => void; searchUrl: string; nbaUrl: string | null }) {
  const { lang, tr } = useI18n(), frame = useRef<HTMLIFrameElement>(null), failed = useRef(new Set<string>()), [refused, setRefused] = useState<string[]>([]);
  const [now, setNow] = useState<VideoSource | null>(sources[0] ?? null), [run, setRun] = useState(0), [state, setState] = useState<"wait" | "play" | "silent">("wait");
  const start = useCallback((s: VideoSource | null) => { setNow(s); setState("wait"); setRun((r) => r + 1); }, []);
  const timed = now?.start != null, at = now?.start ?? 0;

  useEffect(() => {
    if (!now) return;
    // Le lecteur Bilibili n'envoie ni erreur ni fin de lecture : on attend seulement son chargement.
    if (isBilibili(now.youtubeId)) {
      const silence = setTimeout(() => setState((s) => (s === "wait" ? "silent" : s)), SILENCE_MS);
      return () => clearTimeout(silence);
    }
    let heard = false, ended = false, reveal: ReturnType<typeof setTimeout> | undefined;
    const send = (m: object) => frame.current?.contentWindow?.postMessage(JSON.stringify({ ...m, id: 1, channel: "widget" }), YT);
    /* Prise de contact de l'API IFrame : répétée jusqu'à la première réponse du lecteur */
    const hello = setInterval(() => { if (heard) return clearInterval(hello); send({ event: "listening" }); }, 300);
    const silence = setTimeout(() => { if (!heard) setState("silent"); }, SILENCE_MS);
    const listen = (m: MessageEvent) => {
      if (m.origin !== YT || m.source !== frame.current?.contentWindow) return;
      let x; try { x = typeof m.data === "string" ? JSON.parse(m.data) : m.data; } catch { return; }
      if (!heard) {
        heard = true;
        for (const e of ["onError", "onStateChange"]) send({ event: "command", func: "addEventListener", args: [e] });
        reveal = setTimeout(() => setState("play"), 2500); // lecture automatique bloquée : on montre le lecteur
      }
      if (x?.event === "onError") {
        failed.current.add(now.youtubeId);
        setRefused([...failed.current]);
        return start(sources.find((s) => !failed.current.has(s.youtubeId)) ?? null);
      }
      const s = x?.event === "onStateChange" ? x.info : x?.info?.playerState;
      if (s === 1) setState("play");
      if (s === 0 && !ended) { ended = true; onEnd(); }
    };
    addEventListener("message", listen);
    return () => { clearInterval(hello); clearTimeout(silence); clearTimeout(reveal); removeEventListener("message", listen); };
  }, [now, run, sources, start, onEnd]);

  // Lisible dans ce pays, mais refusé sur un autre site que YouTube : cas de NBA Extra. YouTube reste alors la seule façon de voir ce résumé.
  const french = order.includes("fr") ? all.find((s) => s.region === "fr" && refused.includes(s.youtubeId)) : undefined;
  const lost = !now || state === "silent";
  const bilibili = !!now && isBilibili(now.youtubeId);
  const src = !now ? null : bilibili ? `https://player.bilibili.com/player.html?${new URLSearchParams({ isOutside: "true", bvid: now.youtubeId, autoplay: "1", danmaku: "0", ...(at ? { t: String(at) } : {}) })}` : `${YT}/embed/${now.youtubeId}?${new URLSearchParams({ autoplay: "1", start: String(at), ...(timed && short ? { end: String(at + 14) } : {}), playsinline: "1", rel: "0", enablejsapi: "1", hl: LOCALE[lang], origin: location.origin })}`;
  const pick = (s: VideoSource) => { failed.current.delete(s.youtubeId); setRefused([...failed.current]); if (s.region) onPick(s.region); start(s); };
  return (
    <>
      <div className={`relative ${recap ? "" : "mt-4"} aspect-video overflow-hidden rounded-lg border border-line bg-bg`}>
        {lost ? (
          <div className="grid size-full place-content-center gap-3 p-4 text-center" role="status">
            <p className="mx-auto max-w-xs text-sm text-mut">{now ? tr("clip.unreachable", { site: siteOf(now.youtubeId) }) : tr("clip.unavailable")}</p>
            <div className="flex flex-wrap justify-center gap-2"><ExtLink href={searchUrl} main>{tr("clip.watch")}</ExtLink>{nbaUrl && <ExtLink href={nbaUrl}>{tr("clip.official")}</ExtLink>}</div>
          </div>
        ) : (
          <>
            <iframe key={`${now.youtubeId}-${run}`} ref={frame} title={title} src={src!} className="size-full" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" onLoad={bilibili ? () => setState("play") : undefined} />
            {state === "wait" && <div className="absolute inset-0 grid place-items-center bg-bg" role="status" aria-label={tr("site.loading")}><span className="alerte size-3 rounded-full bg-teal" /></div>}
          </>
        )}
      </div>
      <Streams all={all} now={now} refused={refused} lost={lost} onPick={pick} />
      {!lost && !timed && !recap && <p className="note mt-3">{tr("clip.untimed")}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {french && french.youtubeId !== now?.youtubeId && <ExtLink href={watchUrl(french.youtubeId, french.start ?? 0)} main>{tr("clip.openFrench")}</ExtLink>}
        {now && <button className={`btn ${lost || french ? "" : "btn-on"}`} onClick={() => start(now)}><RotateCcw size={16} aria-hidden="true" />{tr(lost ? "site.retry" : timed ? "clip.replay" : "clip.restart")}</button>}
        {now && <ExtLink href={watchUrl(now.youtubeId, at)}>{tr(timed ? "clip.openClip" : "clip.openRecap", { site: siteOf(now.youtubeId) })}</ExtLink>}
        {!lost && <ExtLink href={searchUrl}>{tr("clip.search")}</ExtLink>}
      </div>
    </>
  );
}
