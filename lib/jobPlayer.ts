/** Un chiffre du ralenti : son instant, les secondes nécessaires pour le lire, et la fin de son décompte s'il défile */
export interface Stop { at: number; read: number; until?: number }
/** Ce que la page affiche. step : dernier chiffre dévoilé par le ralenti (-1 : aucun). settled : sa valeur définitive est atteinte. */
export interface View { t: number; mode: Mode; step: number; settled: boolean }
/** Lecteur YouTube piloté par l'API IFrame (postMessage) : passages à vitesse réelle, puis au ralenti, sans le son. */
export const YT = "https://www.youtube-nocookie.com";
export type Mode = "both" | "slow" | "real" | null;
export type Status = "hint" | "real" | "hintSlow" | "hintStart" | "done" | "refused";
interface Options { frame: HTMLIFrameElement; d0: number; segs?: [number, number][]; /** Secondes de plus à vitesse réelle avant le ralenti */ tail?: number; stops: () => Stop[]; onView: (v: View) => void; onStatus: (s: Status) => void }

/** Vitesse du ralenti, et secondes laissées à une valeur qui vient de finir de défiler */
const SLOW = 0.25, SETTLE = 2;

export class JobPlayer {
  private last = { ct: 0, at: 0, rate: 1, state: -1 };
  private ready = false; private mode: Mode = null; private goal: number | null = null; private asked = 0; private seg = 0;
  /** auto : le bouton de lecture de YouTube lance aussi l'analyse, une fois. entered : le passage mesuré a commencé (une publicité peut le précéder). */
  private auto = true; private entered = false;
  /** Au ralenti, un seul chiffre à la fois : le suivant attend que le précédent soit lu, sur une image arrêtée si besoin. */
  private step = -1; private since = 0; private need = 0; private settled = true;
  /** Arrêt sur image : demandé (hold), puis confirmé par YouTube (paused) ; sent : dernier ordre envoyé, répété tant qu'il n'est pas suivi. */
  private hold = false; private paused = false; private sent = 0; private waking = false;
  private muted = false; private cut = false; private raf = 0; private hello: ReturnType<typeof setInterval>;
  private shown: View | null = null;

  private o: Options;

  constructor(o: Options) {
    this.o = o;
    this.last.ct = o.d0;
    this.hello = setInterval(() => { if (!this.ready) this.send({ event: "listening" }); }, 300);
    addEventListener("message", this.hear);
    this.raf = requestAnimationFrame(this.tick);
  }
  stop() { clearInterval(this.hello); cancelAnimationFrame(this.raf); removeEventListener("message", this.hear); }

  private send(m: object) { this.o.frame.contentWindow?.postMessage(JSON.stringify({ ...m, id: 1, channel: "widget" }), YT); }
  private cmd(func: string, ...args: unknown[]) { this.send({ event: "command", func, args }); }
  private hear = (e: MessageEvent) => {
    if (e.origin !== YT || e.source !== this.o.frame.contentWindow) return;
    let x; try { x = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch { return; }
    if (!this.ready) { this.ready = true; for (const n of ["onError", "onStateChange"]) this.cmd("addEventListener", n); }
    if (x?.event === "onError") return this.o.onStatus("refused");
    const i = x?.info; if (!i || typeof i !== "object") return;
    const at = performance.now();
    if (i.playerState != null) this.last = { ...this.last, ct: this.position(), at, state: i.playerState };
    if (i.playbackRate != null) this.last = { ...this.last, ct: this.position(), at, rate: i.playbackRate };
    if (i.muted != null) this.muted = i.muted;
    if (i.currentTime != null) this.last = { ...this.last, ct: i.currentTime, at };
  };
  /** Le lecteur donne sa position environ quatre fois par seconde : elle est prolongée à la vitesse de lecture. */
  private position() { const l = this.last; return l.ct + (l.state === 1 ? Math.min(1, (performance.now() - l.at) / 1000) * l.rate : 0); }
  private sound(off: boolean) {
    if (off && !this.muted) { this.cmd("mute"); this.cut = true; } else if (!off && this.cut) { this.cmd("unMute"); this.cut = false; }
  }
  private play(mode: Mode, rate: number, t: number) {
    this.auto = false; this.entered = false; this.mode = mode; this.goal = this.o.d0 + t; this.asked = performance.now();
    this.hold = this.paused = this.waking = false; this.sent = this.asked;
    this.cmd("setPlaybackRate", rate); this.sound(rate < 1); this.cmd("seekTo", this.goal, true); this.cmd("playVideo");
    this.o.onStatus(rate < 1 ? "hintSlow" : mode === "both" ? "hint" : "real");
  }
  private free(s: Status = "real") { this.mode = null; this.hold = this.waking = false; this.cmd("setPlaybackRate", 1); this.sound(false); this.o.onStatus(s); }
  real(mode: "both" | "real") { if (this.o.segs) { this.step = -1; this.play(mode, 1, this.o.segs[0][0] - 0.3); } }
  slow() { this.step = -1; this.need = 0; this.settled = true; this.enter(0); }
  private enter(i: number) { const s = this.o.segs; if (s) { this.seg = i; this.need = 0; this.play("slow", SLOW, s[i][0] - 0.1); } }
  /** Ralenti depuis un instant de la courbe : les chiffres déjà passés sont considérés comme lus. */
  go(t: number) {
    if (!this.o.segs) return;
    this.step = this.o.stops().filter((s) => s.at <= t).length - 1; this.need = 0; this.settled = true;
    this.seg = segmentAt(this.o.segs, t); this.play("slow", SLOW, t);
  }
  /** Ralenti depuis un chiffre, affiché aussitôt */
  fact(n: number) {
    const s = this.o.stops()[n]; if (!this.o.segs || !s) return;
    this.seg = segmentAt(this.o.segs, s.at); this.play("slow", SLOW, s.at); this.reveal(n, s);
  }
  private reveal(n: number, s: Stop) { this.step = n; this.since = performance.now(); this.need = s.read; this.settled = s.until == null; }

  /** Un pas du ralenti : dévoile, fige, relance, puis passe à la suite. */
  private advance(t: number) {
    const now = performance.now(), state = this.last.state, stops = this.o.stops(), segs = this.o.segs!, end = segs[this.seg][1] + 0.1;
    if (this.hold) {
      if (state === 2) this.paused = true;
      else if (state === 1 && this.paused) { this.hold = this.paused = false; this.need = 0; } // relancé à la main
      else if (state === 1 && now - this.sent > 400) { this.sent = now; this.cmd("pauseVideo"); }
    } else if (this.waking) {
      if (state === 1) this.waking = false; else if (now - this.sent > 700) { this.sent = now; this.cmd("playVideo"); }
    }
    if (!this.hold && state !== 1) return;
    const cur = stops[this.step];
    if (!this.settled && cur && t >= cur.until! - 0.005) { this.settled = true; this.need = Math.max(this.need, (now - this.since) / 1000 + SETTLE); }
    let left = this.need - (now - this.since) / 1000;
    const next = stops[this.step + 1], here = !!next && segmentAt(segs, next.at) === this.seg;
    if (here && t >= next.at - 0.005 && left <= 0) { this.reveal(this.step + 1, next); left = next.read; }
    const after = stops[this.step + 1], limit = after && segmentAt(segs, after.at) === this.seg ? after.at : end;
    const run = Math.max(0, limit - t) / SLOW; // secondes de film avant la suite
    if (!this.hold && this.settled && left > run + 0.25) { this.hold = true; this.paused = false; this.sent = now; this.cmd("pauseVideo"); }
    else if (t >= end && left <= 0 && limit === end) {
      if (this.seg < segs.length - 1) this.enter(this.seg + 1);
      else { if (!this.hold) this.cmd("pauseVideo"); this.free("done"); }
    } else if (this.hold && left <= run) { this.hold = this.paused = false; this.waking = true; this.sent = now; this.cmd("playVideo"); }
  }

  private tick = () => {
    const { segs, d0 } = this.o, v = this.position(), t = v - d0;
    const playing = this.last.state === 1;
    if (segs && playing && this.auto) { this.auto = false; if (t > -5 && t < segs[0][0] + 0.6) { this.mode = "both"; this.o.onStatus("hint"); } }
    if (this.goal != null && playing && v > this.goal - 0.6 && v < this.goal + (this.mode === "slow" ? 0.3 : 1.5)) { this.goal = null; this.since = performance.now(); }
    if (this.goal != null && performance.now() - this.asked > 5000 && this.last.state !== 1) { this.asked = Infinity; this.o.onStatus("hintStart"); }
    if (segs && this.mode && this.goal == null && (playing || this.mode === "slow")) {
      const end = segs[segs.length - 1][1] + (this.mode === "both" ? this.o.tail ?? 0 : 0);
      const out = t < segs[0][0] - 1 || t > end + 2;
      if (!out) this.entered = true;
      if (out) { if (this.entered) this.free(); }
      else if (this.mode === "slow") {
        if (playing && this.last.rate !== SLOW && performance.now() - this.asked > 1500) { this.asked = performance.now(); this.cmd("setPlaybackRate", SLOW); }
        this.advance(t);
      }
      else if (t > end + 0.1) { if (this.mode === "both") this.slow(); else this.free(); }
    }
    const w = this.shown;
    if (segs && !(w && Math.abs(t - w.t) < 0.004 && this.mode === w.mode && this.step === w.step && this.settled === w.settled)) this.o.onView(this.shown = { t, mode: this.mode, step: this.step, settled: this.settled });
    this.raf = requestAnimationFrame(this.tick);
  };
}
/** Passage mesuré le plus proche de l'instant t */
export const segmentAt = (segs: [number, number][], t: number) => {
  let k = 0, best = Infinity;
  segs.forEach(([a, b], i) => { const d = Math.max(a - t, t - b, 0); if (d < best) { best = d; k = i; } });
  return k;
};
