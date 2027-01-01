"use client";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useGeoVideoSource } from "@/hooks/useGeoVideoSource";
import { COURT } from "@/lib/court";
import { metres, sn } from "@/lib/format";
import { clipAt, tone, victimRows } from "@/lib/stats";
import { playlist, type Region, siteOf, sourcesOf, watchUrl } from "@/lib/videoSources";
import { type Drawer, useDash } from "./context";
import { useI18n } from "./i18n";
import { EASE, KV, ShareButton, useModal } from "./ui";
import { ExtLink, VideoPlayer } from "./VideoPlayer";

const safe = (u?: string | null) => (/^https:\/\/www\.nba\.com\//.test(u ?? "") ? u! : null);

export function VideoDrawer({ list, at, victim, onClose }: Drawer & { onClose: () => void }) {
  const { lang, tr, rich, day, longDay, ord, quarter, dist } = useI18n(), { d, config } = useDash(), ref = useModal(), order = useGeoVideoSource(lang, config.iframe);
  const [i, setI] = useState(at), [auto, setAuto] = useState(true), [picked, setPicked] = useState<Region | null>(null);
  const e = list[i], c = e == null ? null : clipAt(d, e), v = victim == null ? null : d.victims[victim], r = victim == null ? null : victimRows(d)[victim];
  const best = useCallback((k: number) => (order && list[k] != null ? playlist(sourcesOf(d, clipAt(d, list[k])), order, picked) : []), [d, list, order, picked]);
  const all = useMemo(() => (e == null ? [] : sourcesOf(d, clipAt(d, e))), [d, e]), sources = useMemo(() => best(i), [best, i]);
  const playable = useCallback((k: number) => config.iframe && best(k)[0]?.start != null, [best, config.iframe]);
  const chain = list.filter((_, k) => playable(k)).length > 1, next = useCallback(() => { if (!auto || !playable(i)) return; const n = list.findIndex((_, k) => k > i && playable(k)); if (n > 0) setI(n); }, [auto, i, list, playable]);

  const name = c?.n ? tr("hero.milestone", { n: ord(c.n, true) }) : c ? tr("clip.on", { name: c.victimName ?? "" }) : v?.nom ?? "";
  // Recherche écrite dans la langue affichée, qui suit par défaut celle du navigateur
  const query = c && (c.victimName ? tr("clip.query", { name: c.victimName, date: longDay(c.date) }) : tr("clip.queryGame", { team: d.teams[c.opponent], date: longDay(c.date) }));
  const searchUrl = `https://www.youtube.com/results?${new URLSearchParams({ search_query: query ?? "" })}`, nbaUrl = safe(c?.nbaPlayByPlayUrl), only = sources[0];
  return (
    <dialog ref={ref} aria-labelledby="fiche" className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent text-ink backdrop:bg-transparent" onCancel={(x) => { x.preventDefault(); onClose(); }}
      onKeyDown={(x) => { if ((x.target as Element).matches("input")) return; if (x.key === "ArrowRight" && i < list.length - 1) setI(i + 1); if (x.key === "ArrowLeft" && i > 0) setI(i - 1); }}>
      <motion.div className="absolute inset-0 bg-black/70" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
      <motion.aside className="absolute inset-y-0 right-0 w-full max-w-[480px] overflow-y-auto border-l border-line bg-card p-5" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.28, ease: EASE }}>
        <div className="flex items-start justify-between gap-4"><div><h2 id="fiche" className="text-2xl font-medium">{name}</h2>{c && <p className="note mt-1">{list.length > 1 && rich("clip.of", { i: i + 1, n: list.length }, { n: (t) => <span className="num">{t}</span> })}{tr("clip.where", { team: d.teams[c.opponent], date: longDay(c.date) })}</p>}</div><button className="btn w-11 shrink-0 px-0" aria-label={tr("common.close")} onClick={onClose}><X size={19} aria-hidden="true" /></button></div>
        {c ? (
          <>
            {config.iframe && all.length > 0 ? (
              order ? <VideoPlayer key={i} sources={sources} all={all} onPick={setPicked} title={name} short={auto && chain} onEnd={next} searchUrl={searchUrl} nbaUrl={nbaUrl} />
                : <div className="sk mt-4 aspect-video" role="status" aria-label={tr("site.loading")} />
            ) : (
              <>
                <div className="mt-4 overflow-hidden rounded-lg border border-line bg-bg"><svg viewBox="-252 -54 504 240" className="block w-full" aria-hidden="true"><path d={COURT} fill="none" stroke="#3B4555" strokeWidth="2" /><circle r="7.5" fill="none" stroke="#FF8200" strokeWidth="2.4" />{c.x != null && typeof e === "number" && <circle cx={c.x} cy={Math.min(c.y!, 176)} r="11" fill={tone(d, e)} stroke="#fff" strokeWidth="2" />}</svg></div>
                {!only && <p className="note mt-3">{tr("clip.noVideo")}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {only && <ExtLink href={watchUrl(only.youtubeId, only.start ?? only.skip ?? 0)} main>{tr(only.start != null ? "clip.openClip" : "clip.openRecap", { site: siteOf(only.youtubeId) })}</ExtLink>}
                  <ExtLink href={searchUrl} main={!only}>{tr("clip.search")}</ExtLink>
                </div>
              </>
            )}
            {config.nba && nbaUrl && <div className="mt-2"><ExtLink href={nbaUrl}>{tr("clip.pbp")}</ExtLink></div>}
            {c.quarter && <div className="mt-5"><KV rows={[[tr("clip.moment"), `${quarter(c.quarter)}, ${c.clock}`], [tr("clip.shot"), c.shotType === "3PT" ? tr("clip.three") : tr("clip.two")], [tr("clip.distance"), c.x == null || c.estimated === "place" ? tr("clip.unknown") : tr("clip.fromRim", { d: dist(metres(c.x, c.y!)) })]]} />{c.estimated && <p className="note mt-2">{tr("court.estimated")}</p>}</div>}
            {list.length > 1 && <div className="mt-3 grid grid-cols-2 gap-2"><button className="btn" disabled={i < 1} onClick={() => setI(i - 1)}><ChevronLeft size={17} aria-hidden="true" />{tr("clip.prev")}</button><button className="btn" disabled={i >= list.length - 1} onClick={() => setI(i + 1)}>{tr("clip.next")}<ChevronRight size={17} aria-hidden="true" /></button></div>}
            {chain && <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-mut"><input type="checkbox" className="size-4.5 accent-accent" checked={auto} onChange={(x) => setAuto(x.target.checked)} />{tr("clip.auto")}</label>}
          </>
        ) : <p className="note mt-4">{tr("clip.notImported")}</p>}
        {v && r && (
          <section className="mt-6 border-t border-line pt-5"><h3 className="text-lg font-medium">{tr("clip.versus", { name: v.nom })}</h3><p className="mt-2 mb-4 flex items-baseline gap-3"><span className="big text-5xl">{v.total}</span><span className="text-mut">{tr("clip.suffered", { n: v.total })}</span></p>
            <KV rows={[...d.seasons.filter((s) => r.bySeason[s.annee]).map((s): [string, number] => [sn(s.annee), r.bySeason[s.annee]]), ...([0, 1, 2, 3] as const).map((k): [string, number] => [tr(`zones.${k}`), r.zones[k]]).filter((x) => x[1]), ...Object.entries(r.games).filter((x) => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 1).map(([g, n]): [string, string] => [tr("clip.worst"), `${n}, ${day(d.games[+g][0])}`])]} /><div className="mt-4"><ShareButton card={() => ({ type: "player", d, id: v.id })} /></div></section>
        )}
      </motion.aside>
    </dialog>
  );
}
