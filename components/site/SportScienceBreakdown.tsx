"use client";
import { motion, type MotionValue, useAnimationFrame, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { Mic, Pause, Play, RotateCcw, Snail, Video, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { BlockAudio } from "@/lib/blockAudio";
import { COURT } from "@/lib/court";
import { LOCALE } from "@/lib/i18n";
import { impactPoint, type Point, TIMES, type TopBlock } from "@/lib/top10";
import { useI18n } from "./i18n";
import { Action } from "./ui";

const PHASES = ["phaseShot", "phaseRun", "phaseSpan", "phaseImpact"] as const;
const phaseAt = (t: number) => (t >= TIMES.impact ? 3 : t >= TIMES.span ? 2 : t >= TIMES.run ? 1 : t > 0 ? 0 : -1);
const TICKS = 8;
/** Envergure de 2,44 m, en dixièmes de pied */
const SPAN = 80, REACH = 46;

/* Voix du navigateur : la liste arrive parfois après le chargement. */
const speech = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);
const onVoices = (f: () => void) => { const s = speech(); s?.addEventListener?.("voiceschanged", f); return () => s?.removeEventListener?.("voiceschanged", f); };

function Gauge({ t, order, label, value, max, show }: { t: MotionValue<number>; order: number; label: string; value: number; max: number; show: (v: number) => string }) {
  const from = TIMES.gauges + order * 0.15, k = useTransform(t, [from, from + 0.9], [0, 1]);
  const text = useTransform(k, (v) => show(value * v)), scaleX = useTransform(k, (v) => (v * value) / max);
  return (
    <div>
      <dt className="text-sm text-ink/75">{label}</dt>
      <dd className="mt-1"><span className="sr-only">{show(value)}</span><motion.span aria-hidden="true" className="big block text-3xl sm:text-4xl">{text}</motion.span>
        <span aria-hidden="true" className="mt-2 block h-1.5 overflow-hidden rounded bg-line"><motion.span className="block h-full w-full origin-left rounded bg-teal" style={{ scaleX }} /></span></dd>
    </div>
  );
}

/** Schéma vu de dessus, cadré sur l'action. Toute l'animation dépend de t, en secondes. */
function Diagram({ t, b }: { t: MotionValue<number>; b: TopBlock }) {
  const { tr } = useI18n(), id = useId(), { shooter: s, wembyStart: w } = b.biomechanics.tacticalCoordinates;
  const { hit, stop, angle, box } = useMemo(() => {
    const hit = impactPoint(s), d = Math.hypot(w[0] - hit[0], w[1] - hit[1]) || 1, stop: Point = [hit[0] + ((w[0] - hit[0]) / d) * 17, hit[1] + ((w[1] - hit[1]) / d) * 17];
    const xs = [s[0], w[0], 0], ys = [s[1], w[1], 0], cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const width = Math.max(250, Math.max(...xs) - Math.min(...xs) + 110, (Math.max(...ys) - Math.min(...ys) + 90) * 1.6), height = width / 1.6;
    // Rien à montrer au-delà de la ligne de fond
    return { hit, stop, angle: Math.atan2(hit[1] - w[1], hit[0] - w[0]), box: [cx - width / 2, Math.max(-62, cy - height / 2), width, height] };
  }, [s, w]);
  const u = box[2] / 250, out: Point = [hit[0] + (hit[0] - stop[0]) * 3.4 + 26, hit[1] + (hit[1] - stop[1]) * 3.4 + 26], { release, run, span, impact } = TIMES;
  const ease = (v: number) => 1 - (1 - v) ** 2;
  const ballX = useTransform(t, [release, impact, impact + 0.7], [s[0], hit[0], out[0]]), ballY = useTransform(t, [release, impact, impact + 0.7], [s[1], hit[1], out[1]]);
  const ballR = useTransform(t, [release, impact, impact + 0.7], [4.2 * u, 6 * u, 4.2 * u]), ballO = useTransform(t, [impact + 0.45, impact + 0.8], [1, 0.25]);
  const pulse = useTransform(t, [0, release + 0.3], [8 * u, 26 * u]), pulseO = useTransform(t, [0, 0.05, release + 0.3], [0, 0.9, 0]), shot = useTransform(t, [release, run + 0.5], [0, 1]);
  const go = useTransform(t, [run, impact - 0.1], [0, 1], { ease }), wx = useTransform(go, (v) => w[0] + (stop[0] - w[0]) * v), wy = useTransform(go, (v) => w[1] + (stop[1] - w[1]) * v);
  const cone = useTransform(t, [span, impact], [0, 1], { ease }), coneO = useTransform(t, [span, span + 0.15, impact + 0.6, impact + 1.2], [0, 1, 1, 0.45]);
  const wave = useTransform(t, [impact, impact + 0.8], [0, 1]), waveR = useTransform(wave, (v) => v * 62 * u), waveR2 = useTransform(wave, (v) => Math.max(0, v - 0.2) * 52 * u), waveO = useTransform(wave, [0, 0.02, 1], [0, 1, 0]), flash = useTransform(t, [impact - 0.02, impact, impact + 0.35], [0, 1, 0]);
  const sector = useTransform(() => {
    const k = cone.get(), x = wx.get(), y = wy.get(), at = (f: number, side: number) => `${(x + (Math.cos(angle) * f - Math.sin(angle) * side) * k).toFixed(1)} ${(y + (Math.sin(angle) * f + Math.cos(angle) * side) * k).toFixed(1)}`;
    return `M${x} ${y}L${at(REACH * 0.62, -SPAN / 2)}Q${at(REACH * 1.25, 0)} ${at(REACH * 0.62, SPAN / 2)}Z`;
  });
  return (
    <svg viewBox={box.join(" ")} role="img" aria-label={tr("top10.diagram", { name: b.victim })} className="block aspect-[1.6] w-full bg-[radial-gradient(circle_at_50%_30%,#10262a,#07090c_75%)]">
      <defs><radialGradient id={id}><stop offset="0" stopColor="#fff" /><stop offset=".35" stopColor="#7FF5EE" stopOpacity=".8" /><stop offset="1" stopColor="#00B2A9" stopOpacity="0" /></radialGradient></defs>
      <path d={COURT} fill="none" stroke="#5B6777" strokeWidth={1.2 * u} />
      <circle r="7.5" fill="none" stroke="#FF8200" strokeWidth={2 * u} />
      {/* Tir : du tireur vers le panier */}
      <motion.path d={`M${s}L0 0`} stroke="#FF8200" strokeWidth={1.4 * u} strokeDasharray={`${4 * u} ${4 * u}`} opacity={0.75} fill="none" style={{ opacity: shot }} />
      <motion.circle cx={s[0]} cy={s[1]} fill="none" stroke="#FF8200" strokeWidth={1.8 * u} style={{ opacity: pulseO }} r={pulse} />
      {/* Course de fermeture */}
      <path d={`M${w}L${stop}`} stroke="#00B2A9" strokeOpacity=".28" strokeWidth={1.4 * u} strokeDasharray={`${3 * u} ${3 * u}`} />
      <motion.path d={`M${w}L${stop}`} stroke="#00B2A9" strokeWidth={3 * u} strokeLinecap="round" fill="none" style={{ pathLength: go, opacity: useTransform(go, [0, 0.02], [0, 1]) }} />
      <circle cx={w[0]} cy={w[1]} r={4 * u} fill="none" stroke="#00B2A9" strokeWidth={1.4 * u} />
      {/* Envergure : secteur dont la corde mesure 2,44 m */}
      <motion.path d={sector} fill="#00B2A9" fillOpacity=".24" stroke="#7FF5EE" strokeWidth={1.2 * u} strokeLinejoin="round" style={{ opacity: coneO }} />
      <circle cx={s[0]} cy={s[1]} r={8 * u} fill="#EF426F" stroke="#fff" strokeWidth={1.6 * u} />
      <motion.circle cx={wx} cy={wy} r={9 * u} fill="#00B2A9" stroke="#fff" strokeWidth={1.8 * u} /><motion.text x={wx} y={wy} textAnchor="middle" dy=".36em" fontSize={11 * u} fontWeight="700" fill="#04201e" className="font-disp">1</motion.text>
      {/* Impact */}
      <motion.circle cx={hit[0]} cy={hit[1]} r={30 * u} fill={`url(#${id})`} style={{ opacity: flash }} />
      <motion.circle cx={hit[0]} cy={hit[1]} fill="none" stroke="#7FF5EE" strokeWidth={2.6 * u} style={{ opacity: waveO }} r={waveR} />
      <motion.circle cx={hit[0]} cy={hit[1]} fill="none" stroke="#fff" strokeWidth={1.4 * u} style={{ opacity: waveO }} r={waveR2} />
      <motion.circle cx={ballX} cy={ballY} r={ballR} fill="#FF8200" stroke="#3a1c00" strokeWidth={0.8 * u} style={{ opacity: ballO }} />
    </svg>
  );
}

export function SportScienceBreakdown({ b, video, onVideo }: { b: TopBlock; video: "videoClip" | "videoRecap" | "videoFind"; onVideo: () => void }) {
  const { lang, tr, num, dist } = useI18n(), still = useReducedMotion(), t = useMotionValue(0), bio = b.biomechanics;
  const [playing, setPlaying] = useState(false), [ended, setEnded] = useState(false), [phase, setPhase] = useState(-1), [slow, setSlow] = useState(false), [sound, setSound] = useState(false), [voice, setVoice] = useState(false);
  const audio = useRef<BlockAudio | null>(null), tick = useRef(0), en = lang === "en", speed = slow ? 0.25 : 1;
  // Pas de liste de voix : on laisse le navigateur choisir. Une liste sans la langue : l'option est retirée.
  const noVoice = useSyncExternalStore(onVoices, () => { const s = speech(), l = s?.getVoices() ?? []; return !s || (l.length > 0 && !l.some((v) => v.lang.toLowerCase().startsWith(lang))); }, () => false);

  const show = {
    reach: (v: number) => dist(v, en ? 1 : 2),
    reaction: (v: number) => `${num(v, 2)} s`,
    speed: (v: number) => (en ? `${num(v * 0.621371, 1)} mph` : `${num(v, 1)} km/h`),
    leap: (v: number) => (en ? `${num(v / 2.54, 0)} in` : `${num(v, 0)} cm`),
  };
  const words = tr("top10.voiceText", { n: String(b.rank), title: b.title[lang], name: b.victim, speed: show.speed(bio.closingSpeed), reaction: show.reaction(bio.reactionTime), reach: show.reach(bio.maxReach), leap: show.leap(bio.verticalLeap) });
  const hush = () => { audio.current?.stop(); speech()?.cancel(); };
  const say = (rate: number) => {
    const s = speech();
    if (!s) return;
    s.cancel();
    const u = new SpeechSynthesisUtterance(words), v = s.getVoices().find((x) => x.lang.replace("_", "-") === LOCALE[lang]) ?? s.getVoices().find((x) => x.lang.toLowerCase().startsWith(lang));
    u.lang = LOCALE[lang]; u.rate = rate;
    if (v) u.voice = v;
    s.speak(u);
  };
  const start = useCallback(() => {
    if (still) { t.set(TIMES.end); setPhase(3); setEnded(true); return; }
    t.set(0); tick.current = 0; setPhase(0); setEnded(false); setPlaying(true);
  }, [still, t]);
  // L'analyse part d'elle-même à l'ouverture, sans son.
  useEffect(() => { const id = setTimeout(start, 350); return () => clearTimeout(id); }, [start]);
  useEffect(() => () => { audio.current?.close(); audio.current = null; speech()?.cancel(); }, []);
  // La langue peut changer sans quitter la page : la phrase en cours n'a plus de sens.
  useEffect(() => () => { speech()?.cancel(); }, [lang]);

  useAnimationFrame((_, delta) => {
    if (!playing) return;
    const from = t.get(), to = Math.min(TIMES.end, from + (Math.min(delta, 100) / 1000) * speed), past = (x: number) => from < x && to >= x, a = sound ? audio.current : null;
    t.set(to);
    if (phaseAt(to) !== phase) setPhase(phaseAt(to));
    if (past(TIMES.run)) a?.sweep((TIMES.impact - TIMES.run) / speed, speed);
    if (past(TIMES.impact)) a?.hit(speed);
    const step = Math.floor(((to - TIMES.gauges) / (TIMES.end - TIMES.gauges)) * TICKS);
    if (to >= TIMES.gauges && step > tick.current) { tick.current = step; a?.tick(speed); }
    if (to >= TIMES.end) { setPlaying(false); setEnded(true); }
  });

  const press = () => {
    if (playing) { hush(); setPlaying(false); return; }
    hush();
    if (phase >= 0 && !ended) setPlaying(true); else start();
    if (sound && voice && !noVoice) say(slow ? 0.8 : 1.05);
  };
  const toggleSound = () => {
    if (sound) { hush(); setSound(false); return; }
    audio.current ??= new BlockAudio();
    audio.current.resume();
    setSound(true);
    if (!playing) start();
    if (voice && !noVoice) say(slow ? 0.8 : 1.05);
  };
  const toggleVoice = (on: boolean) => { setVoice(on); if (on) say(slow ? 0.8 : 1.05); else speech()?.cancel(); };
  const toggleSlow = () => { audio.current?.stop(); setSlow(!slow); };
  const watch = () => { hush(); setPlaying(false); onVideo(); };
  const label = playing ? "pause" : phase < 0 ? "play" : ended ? "replay" : "resume";
  return (
    <section aria-label={tr("top10.studio")} className="border-t border-line bg-bg/60">
      <div className="grid lg:grid-cols-[1.35fr_1fr]">
        <div className="min-w-0 lg:border-r lg:border-line">
          <div>
            <p aria-hidden="true" className="flex flex-wrap gap-x-5 gap-y-1 border-b border-line px-4 py-2.5 text-xs text-ink/80 sm:px-5 sm:text-[13px]"><span className="flex items-center gap-2"><i className="size-2.5 rounded-full bg-teal" />{tr("top10.wemby")}</span><span className="flex items-center gap-2"><i className="size-2.5 rounded-full bg-rose" />{b.victim}</span></p>
            <Diagram t={t} b={b} />
          </div>
          <ol className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line px-4 py-3 text-sm sm:grid-cols-4 sm:px-5">
            {PHASES.map((p, i) => <li key={p} aria-current={phase === i ? "step" : undefined} className={`flex items-center gap-2 leading-snug transition-colors duration-200 ${phase === i ? "font-medium text-ink" : "text-mut"}`}><i aria-hidden="true" className={`size-2 shrink-0 rounded-full ${phase >= i ? "bg-teal" : "bg-dim"}`} />{tr(`top10.${p}`, { d: dist(2.44, en ? 0 : 2).replace(" ", "\u00a0") })}</li>)}
          </ol>
        </div>
        <div className="flex min-w-0 flex-col gap-6 p-4 sm:p-6">
          <dl className="grid grid-cols-2 gap-x-5 gap-y-6">
            <Gauge t={t} order={0} label={tr("top10.reach")} value={bio.maxReach} max={4} show={show.reach} />
            <Gauge t={t} order={1} label={tr("top10.reaction")} value={bio.reactionTime} max={0.4} show={show.reaction} />
            <Gauge t={t} order={2} label={tr("top10.speed")} value={bio.closingSpeed} max={30} show={show.speed} />
            <Gauge t={t} order={3} label={tr("top10.leap")} value={bio.verticalLeap} max={100} show={show.leap} />
          </dl>
          <div className="mt-auto grid gap-2.5">
            <Action className="btn-on w-full" onClick={press}>{playing ? <Pause size={17} aria-hidden="true" /> : !ended ? <Play size={17} aria-hidden="true" /> : <RotateCcw size={17} aria-hidden="true" />}{tr(`top10.${label}`)}</Action>
            <div className="grid grid-cols-2 gap-2.5">
              <button className={`btn px-2 ${slow ? "border-ink! bg-ink text-bg" : ""}`} aria-pressed={slow} onClick={toggleSlow}><Snail size={17} aria-hidden="true" />{tr("top10.slow")}</button>
              <button className={`btn px-2 ${sound ? "border-ink! bg-ink text-bg" : ""}`} aria-pressed={sound} onClick={toggleSound}>{sound ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}{tr(sound ? "top10.soundOn" : "top10.soundOff")}</button>
            </div>
            {sound && <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-ink/85"><input type="checkbox" className="size-4.5 accent-teal" checked={voice && !noVoice} disabled={noVoice} onChange={(e) => toggleVoice(e.target.checked)} /><Mic size={16} aria-hidden="true" />{tr(noVoice ? "top10.noVoice" : "top10.voice")}</label>}
            <button className="btn w-full" onClick={watch}><Video size={17} aria-hidden="true" />{tr(`top10.${video}`)}</button>
          </div>
        </div>
      </div>
      <p className="border-t border-line px-4 py-3 text-[13px] leading-relaxed text-mut sm:px-6">{tr("top10.estimate")}</p>
    </section>
  );
}
