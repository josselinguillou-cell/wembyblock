"use client";
import { Gamepad2, Play, Trophy } from "lucide-react";
import Link from "next/link";
import { type PointerEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { type I18n, type Key, LOCALE } from "@/lib/i18n";
import { at, type Fact, type Job, jobImage, JOBS, type JobId, type Margin, type Tracking, type Value } from "@/lib/jobs";
import { JobPlayer, segmentAt, type Status, type Stop, type View, YT } from "@/lib/jobPlayer";
import { site } from "@/lib/site";
import { watchUrl } from "@/lib/videoSources";
import { useDash } from "./context";
import { useI18n } from "./i18n";
import { Title } from "./ui";
import { ExtLink } from "./VideoPlayer";

const k = (s: string) => `jobs.${s}` as Key;
/** Longueur : centimètres ou pouces sous un mètre */
const length = (i: I18n, m: number, d = 2) => (m < 1 ? (i.lang === "en" ? `${i.num(Math.round(m * 39.37))} in` : `${i.num(Math.round(m * 100))} cm`) : i.dist(m, i.lang === "en" ? 1 : d));
const show = (i: I18n, v: Value, raw = v.v): string =>
  v.k === "len" ? length(i, Number(raw), v.d) : v.k === "s" ? i.tr(k("u.s"), { n: i.num(Number(raw), v.d ?? 0) }) : v.k === "kmh" ? (i.lang === "en" ? `${i.num(Math.round(Number(raw) * 0.6214))} mph` : `${i.num(Number(raw))} km/h`) : v.k === "n" ? i.num(Number(raw)) : String(raw);
const margin = (i: I18n, m: Margin) => ("pm" in m ? `± ${show(i, m.pm)}` : i.tr(k(`m.${m.key}`), m.vars));
const label = (i: I18n, f: Fact) => { const key = `f.${f.n}.n`; return i.tr(k(["toBasket", "result"].includes(f.n) ? f.n : key)); };
const value = (i: I18n, f: Fact) => (f.pre ? i.tr(k(f.pre), { v: show(i, f.v) }) : show(i, f.v));

/** Les sept personnages */
function Cards({ job, pick }: { job: JobId; pick: (id: JobId) => void }) {
  const { tr } = useI18n(), row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const r = row.current!, b = r.querySelector<HTMLElement>("[aria-pressed=true]")!;
    if (r.scrollWidth > r.clientWidth) r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2 });
  }, [job]);
  const card = "relative overflow-hidden rounded-xl text-center max-lg:w-36 max-lg:shrink-0 max-lg:snap-start", name = "block px-1 pt-3.5 pb-4 font-disp text-lg leading-none font-semibold";
  return (
    <div ref={row} role="group" aria-label={tr("jobs.pick")} className="relative -mx-4 mt-3 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pt-3 pb-2 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-7 lg:overflow-visible lg:px-0">
      {JOBS.map((j) => (
        <button key={j.id} aria-pressed={j.id === job} onClick={() => pick(j.id)} className={`${card} bg-[#e8eef0] text-bg transition-transform duration-200 hover:-translate-y-2 ${j.id === job ? "-translate-y-2 ring-3 ring-teal" : ""}`}>
          <Drawing id={j.id} /><span className={name}>{tr(k(`${j.id}.name`))}</span>
        </button>
      ))}
    </div>
  );
}
// Dessins vectoriels du site : rien à optimiser côté serveur.
// eslint-disable-next-line @next/next/no-img-element
const Drawing = ({ id, className = "" }: { id: string; className?: string }) => <img src={jobImage(id)} alt="" width={200} height={250} loading="lazy" decoding="async" className={`block aspect-4/5 w-full ${className}`} />;

const Big = ({ n, v, m, t }: { n: string; v: ReactNode; m: string; t?: string }) => (
  <section className="card flex min-h-52 flex-col justify-center p-5 sm:p-6">
    <h4 className="text-sm font-medium text-teal">{n}</h4>
    <p className="big mt-2 text-5xl sm:text-6xl">{v}</p>
    <p className="mt-2 text-[13px] text-mut">{m}</p>
    {t && <p className="mt-3 leading-relaxed">{t}</p>}
  </section>
);

function Chart({ track, d0, t, quiet, onHover, onPick }: { track: Tracking; d0: number; t: number; /** Pendant l'analyse, pas d'autre chiffre que celui du moment */ quiet: boolean; onHover: (t: number | null) => void; onPick: (t: number) => void }) {
  const i = useI18n(), { tr } = i, box = useRef<SVGSVGElement>(null), [W, setW] = useState(0);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(e.contentRect.width)); o.observe(box.current!); return () => o.disconnect(); }, []);
  const { segs, ball, feet, axis, marks, top, blocks, gap } = track, wide = W >= 600, H = wide ? 270 : 230, L = 34, R = 14, T = 38, B = 24, hole = wide ? 26 : 10;
  const px = (W - L - R - hole * (segs.length - 1) - 8 * segs.length) / segs.reduce((s, [a, b]) => s + b - a, 0);
  const from = segs.map((_, n) => L + 4 + segs.slice(0, n).reduce((s, [a, b]) => s + (b - a) * px + 8 + hole, 0));
  const clamp = (x: number) => { const [a, b] = segs[segmentAt(segs, x)]; return Math.min(b, Math.max(a, x)); };
  const X = (x: number) => { const n = segmentAt(segs, x); return from[n] + (clamp(x) - segs[n][0]) * px; };
  const Y = (m: number) => H - B - (m / top) * (H - T - B);
  const line = (c: [number, number][]) => c.map(([a, b], n) => `${n ? "L" : "M"}${X(a).toFixed(1)} ${Y(b).toFixed(1)}`).join("");
  const time = (e: { clientX: number }) => { const x = e.clientX - box.current!.getBoundingClientRect().left; let n = 0; from.forEach((f, q) => { if (x >= f - 4 - hole / 2) n = q; }); return Math.min(segs[n][1], Math.max(segs[n][0], segs[n][0] + (x - from[n]) / px)); };
  const now = clamp(t), s = segmentAt(segs, t), hb = at(ball[s], now), hf = at(feet[s], now), feetUnit = i.lang === "en", ticks = [0, 1, 2, 3].map((n) => (feetUnit ? [(n * 3) / 3.28084, `${n * 3}${n === 3 ? " ft" : ""}`] : [n, `${n}${n === 3 ? " m" : ""}`]) as [number, string]);
  const near = (m: number) => length(i, Math.round(m * 20) / 20);
  return (
    <div className="card mt-3 p-3 sm:p-4">
      <p className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <span><i className="mr-2 inline-block h-1 w-4 rounded bg-orange align-middle" />{tr("jobs.ball")} {!quiet && <b className="num ml-1">{near(hb)}</b>}</span>
        <span><i className="mr-2 inline-block h-1 w-4 rounded bg-teal align-middle" />{tr("jobs.feet")} {!quiet && <b className="num ml-1">{near(hf)}</b>}</span>
        {!quiet && <span>{gap ? <>{tr("jobs.gap", { who: track.rival! })} <b className="num ml-1">{i.dist(at(gap, now), 1)}</b></> : tr("jobs.count", { n: blocks.filter((b) => t >= b).length, of: blocks.length })}</span>}
      </p>
      <svg ref={box} role="img" aria-label={tr("jobs.chart")} width="100%" height={H} className="mt-2 block cursor-pointer touch-pan-y fill-mut text-xs"
        onPointerMove={(e: PointerEvent) => { if (e.pointerType === "mouse") onHover(time(e)); }} onPointerLeave={() => onHover(null)} onClick={(e) => onPick(time(e))}>
        {W > 0 && <>
          {ticks.map(([m, l]) => <g key={l}><text x={L - 8} y={Y(m) + 4} textAnchor="end">{l}</text>{segs.map(([a, b]) => <line key={a} x1={X(a) - 4} x2={X(b) + 4} y1={Y(m)} y2={Y(m)} className="stroke-line" />)}</g>)}
          {axis.map(([a, l, w]) => (!w || wide) && <text key={a} x={X(a)} y={H - 5} textAnchor="middle">{l}</text>)}
          {segs.map(([a, b]) => <line key={a} x1={X(a) - 4} x2={X(b) + 4} y1={Y(3.05)} y2={Y(3.05)} className="stroke-mut" strokeDasharray="5 5" />)}
          <text x={X(segs[segs.length - 1][1]) + 4} y={Y(3.05) - 7} textAnchor="end">{tr("jobs.rim", { d: i.dist(3.048, feetUnit ? 0 : 2) })}</text>
          {marks.map((m) => (!m.wide || wide) && <g key={m.at}><line x1={X(m.at)} x2={X(m.at)} y1={T - 8} y2={H - B} className="stroke-dim" /><text x={X(m.at) + (m.anchor === "end" ? 4 : m.anchor ? -4 : 0)} y={T - 14} textAnchor={m.anchor ?? "middle"} className="fill-ink text-[13px] font-medium">{m.name ?? tr(k(m.key!))}</text></g>)}
          {feet.map((c, n) => <path key={n} d={line(c)} fill="none" className="stroke-teal" strokeWidth="2.5" strokeLinejoin="round" />)}
          {ball.map((c, n) => <path key={n} d={line(c)} fill="none" className="stroke-orange" strokeWidth="2.5" strokeLinejoin="round" />)}
          <line x1={X(now)} x2={X(now)} y1={T - 8} y2={H - B} className="stroke-ink" strokeWidth="2" data-t={(d0 + now).toFixed(2)} />
          <circle cx={X(now)} cy={Y(hf)} r="6" className="fill-teal stroke-ink" strokeWidth="2" /><circle cx={X(now)} cy={Y(hb)} r="6" className="fill-orange stroke-ink" strokeWidth="2" />
        </>}
      </svg>
    </div>
  );
}

/** Secondes pour lire un chiffre et son texte ; un caractère chinois ou japonais compte pour deux. */
const reading = (...texts: string[]) => Math.min(6, Math.max(3, 1.2 + [...texts.join(" ")].reduce((s, c) => s + (c > "\u2e80" ? 2 : 1), 0) / 17));

function Analysis({ job }: { job: Job }) {
  const i = useI18n(), { tr, lang } = i, { config } = useDash(), frame = useRef<HTMLIFrameElement>(null), player = useRef<JobPlayer>(null);
  const stops = useRef<Stop[]>([]), { track, d0 } = job, segs = track?.segs, start = job.start ?? Math.floor(d0 + (segs?.[0][0] ?? 0)), [now, setNow] = useState<View>({ t: -99, mode: null, step: -1, settled: true }), [hover, setHover] = useState<number | null>(null), [status, setStatus] = useState<Status>("hint");
  useEffect(() => {
    if (!frame.current) return;
    const p = new JobPlayer({ frame: frame.current, d0, segs, tail: job.tail, stops: () => stops.current, onView: setNow, onStatus: setStatus });
    player.current = p;
    return () => p.stop();
  }, [d0, segs, job.tail]);
  // L'adresse du lecteur ne change pas avec la langue du site : la lecture en cours n'est pas interrompue.
  const [src] = useState(() => `${YT}/embed/${job.video}?${new URLSearchParams({ start: String(start), playsinline: "1", rel: "0", enablejsapi: "1", hl: LOCALE[lang], origin: location.origin })}`);

  useEffect(() => { stops.current = job.facts.map((f) => ({ at: f.at!, until: f.until, read: reading(label(i, f), f.t ? tr(k(`f.${f.t}.t`)) : margin(i, f.m)) })); });

  // Un seul chiffre à la fois : celui du ralenti en cours, ou celui de l'instant survolé sur la courbe.
  const t = hover ?? now.t, quiet = hover == null && (now.mode === "both" || now.mode === "slow"), cur = hover != null ? job.facts.filter((f) => hover >= f.at!).length - 1 : now.mode === "slow" ? now.step : -1;
  const f = job.facts[cur] ?? (track && (now.mode || hover != null) ? track.before : job.rest), live = f.live && (hover != null ? hover < f.until! : !now.settled) ? f.live(t) : null;
  return (
    <>
      <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,2.6fr)_minmax(0,1fr)]">
        <div className="aspect-video min-h-52 w-full overflow-hidden rounded-xl border border-line bg-black">
          {config.iframe ? <iframe ref={frame} title={tr("jobs.video")} src={src} className="size-full" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
            : <div className="grid size-full place-content-center"><ExtLink href={watchUrl(job.video, start)} main>{tr("clip.watch")}</ExtLink></div>}
        </div>
        <Big n={label(i, f)} v={live != null ? show(i, f.v, live) : f.v.k === "n" ? tr("common.blocks", { n: f.v.v }) : value(i, f)} m={margin(i, f.m)} t={f.t && tr(k(`f.${f.t}.t`))} />
      </div>
      {track && config.iframe && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button className="btn btn-on max-sm:w-full" onClick={() => player.current?.real("both")}><Play size={16} aria-hidden="true" fill="currentColor" />{tr("jobs.run")}</button>
          <button className="btn max-sm:flex-1" onClick={() => player.current?.slow()}>{tr("jobs.slow")}</button>
          <button className="btn max-sm:flex-1" onClick={() => player.current?.real("real")}>{tr("jobs.real")}</button>
          <p role="status" className="text-sm text-mut max-sm:w-full sm:ml-2">{tr(k(status))}</p>
        </div>
      )}
      {!track && status === "refused" && <p role="status" className="note mt-3">{tr("jobs.refused")}</p>}
      {track && <Chart track={track} d0={d0} t={t} quiet={quiet} onHover={setHover} onPick={(x) => player.current?.go(x)} />}
      <ul className={`mt-3 grid grid-cols-2 gap-3 ${track ? "sm:grid-cols-3 lg:grid-cols-6" : "lg:grid-cols-4"}`}>
        {job.facts.map((x, n) => {
          const later = quiet && n > cur, hide = later || (n === cur && live != null) ? "invisible" : "";
          const body = <><span className="text-[13px] leading-snug text-mut">{label(i, x)}</span><b className={`big mt-1.5 text-2xl ${hide}`}>{value(i, x)}</b><span className={`mt-1.5 text-xs text-mut ${hide}`}>{margin(i, x.m)}</span></>;
          const look = `card flex h-full w-full flex-col items-start p-3.5 text-left transition-opacity duration-200 ${n === cur ? "border-teal!" : x.star ? "border-gold/50!" : ""} ${later ? "opacity-40" : ""}`;
          return <li key={x.n}>{track && config.iframe ? <button className={look} onClick={() => player.current?.fact(n)}>{body}</button> : <div className={look}>{body}</div>}</li>;
        })}
      </ul>
      <p className="note mt-4">{track ? tr("jobs.note", { d: length(i, 0.15), t: show(i, { k: "s", v: 0.05, d: 2 }) }) : tr("jobs.sheet")}{track?.note && ` ${tr(k(track.note))}`}</p>
    </>
  );
}

export function JobsTab() {
  const i = useI18n(), { tr, num, quarter, longDay } = i, [id, setId] = useState<JobId>(JOBS[0].id), job = JOBS.find((j) => j.id === id)!, [a, x, b, y] = job.score;
  // Chaque job a son adresse : /fr/jobs#livreur
  useEffect(() => { const j = JOBS.find((v) => v.id === location.hash.slice(1)); if (j) setId(j.id); }, []);
  const setJob = (v: JobId) => { setId(v); history.replaceState(null, "", `#${v}`); };
  return (
    <>
      <Title sub={tr("jobs.sub")}>{tr("jobs.title")}</Title>
      <Cards job={id} pick={setJob} />
      <header className="mt-6">
        <p className="text-sm font-medium text-teal">{tr("jobs.customer", { n: job.customers.length, names: job.customers.join(", ") })}</p>
        <h3 className="mt-2 text-4xl font-semibold sm:text-5xl">{tr(k(`${id}.name`))}</h3>
        <p className="mt-2 text-lg sm:text-xl">{tr(k(`${id}.line`))}</p>
        <p className="mt-2 text-sm text-mut">{[`${a} ${num(x)}, ${b} ${num(y)}`, quarter(job.quarter), job.clock, longDay(job.date).replace(/ /g, "\u00a0")].join(" · ")}</p>
        <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2"><a className="btn btn-on max-sm:w-full" href={`/jeux/${id}.html`}><Gamepad2 size={18} aria-hidden="true" />{tr("jobs.play")}</a>{site.ranking && <a className="btn max-sm:w-full" href={`/jeux/classement.html#${id}`}><Trophy size={17} aria-hidden="true" />{tr("jobs.ranking")}</a>}{i.lang !== "fr" && <span className="text-sm text-mut">{tr("jobs.playLang")}</span>}</p>
      </header>
      <Analysis key={id} job={job} />
    </>
  );
}

/** Encart de l'accueil : les personnages, puis la page */
export function JobsBanner() {
  const { tr, lang } = useI18n(), all = useMemo(() => JOBS.map((j) => j.id), []);
  return (
    <section aria-label={tr("jobs.title")} className="wrap pb-14 sm:pb-20">
      <div className="card grid items-center overflow-hidden lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <div className="p-6 sm:p-8">
          <h2 className="text-3xl font-semibold sm:text-4xl">{tr("jobs.title")}</h2>
          <p className="mt-3 max-w-md leading-relaxed text-mut">{tr("jobs.teaser")}</p>
          <p className="mt-6 flex flex-wrap gap-3"><Link className="btn btn-on" href={`/${lang}/jobs`}>{tr("jobs.open")}</Link><Link className="btn" data-games href={`/${lang}/games`}><Gamepad2 size={18} aria-hidden="true" />{tr("games.open")}</Link></p>
        </div>
        <div aria-hidden="true" className="flex h-44 sm:h-64">{all.map((id) => <div key={id} className="min-w-0 flex-1 overflow-hidden"><Drawing id={id} className="h-full max-w-none object-cover object-[50%_0]" /></div>)}</div>
      </div>
    </section>
  );
}
