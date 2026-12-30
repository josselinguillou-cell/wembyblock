/** Instant d'un chiffre, et secondes nécessaires pour le lire */
export type Stop = [t: number, read: number];
/** Lecteur YouTube piloté par l'API IFrame (postMessage) : passages à vitesse réelle, puis au ralenti, sans le son. */
export const YT = "https://www.youtube-nocookie.com";
export type Mode = "both" | "slow" | "real" | null;
export type Status = "hint" | "real" | "hintSlow" | "hintStart" | "refused";
interface Options { frame: HTMLIFrameElement; d0: number; segs?: [number, number][]; /** Secondes de plus à vitesse réelle avant le ralenti */ tail?: number; stops: () => Stop[]; onTime: (t: number, mode: Mode) => void; onStatus: (s: Status) => void }

export class JobPlayer {
  private last = { ct: 0, at: 0, rate: 1, state: -1 };
  private ready = false; private mode: Mode = null; private goal: number | null = null; private asked = 0; private seg = 0;
  /** auto : le bouton de lecture de YouTube lance aussi l'analyse, une fois. entered : le passage mesuré a commencé (une publicité peut le précéder). */
  private auto = true; private entered = false;
  /** Au ralenti, arrêt sur image quand le chiffre suivant arrive trop vite */
  private next: Stop[] = []; private resume = 0; private held = 0;
  private muted = false; private cut = false; private raf = 0; private hello: ReturnType<typeof setInterval>;
  private shown = NaN; private shownMode: Mode = null;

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
    this.resume = 0; this.next = mode === "slow" ? this.o.stops().filter(([a]) => a > t) : [];
    this.cmd("setPlaybackRate", rate); this.sound(rate < 1); this.cmd("seekTo", this.goal, true); this.cmd("playVideo");
    this.o.onStatus(rate < 1 ? "hintSlow" : mode === "both" ? "hint" : "real");
  }
  private free() { this.mode = null; this.resume = 0; this.cmd("setPlaybackRate", 1); this.sound(false); this.o.onStatus("real"); }
  real(mode: "both" | "real") { if (this.o.segs) this.play(mode, 1, this.o.segs[0][0] - 0.3); }
  slow(i = 0, from?: number) {
    const s = this.o.segs; if (!s) return;
    this.seg = i; this.play("slow", 0.25, Math.max(s[i][0] - 0.1, from ?? -Infinity));
  }
  /** Ralenti depuis un instant de la courbe */
  go(t: number) { if (this.o.segs) this.slow(segmentAt(this.o.segs, t), t); }

  private tick = () => {
    const { segs, d0 } = this.o, v = this.position(), t = v - d0;
    const playing = this.last.state === 1;
    if (segs && playing && this.auto) { this.auto = false; if (t > -5 && t < segs[0][0] + 0.6) { this.mode = "both"; this.o.onStatus("hint"); } }
    if (this.goal != null && playing && v > this.goal - 0.6 && v < this.goal + (this.mode === "slow" ? 0.3 : 1.5)) this.goal = null;
    if (this.goal != null && performance.now() - this.asked > 5000 && this.last.state !== 1) { this.asked = Infinity; this.o.onStatus("hintStart"); }
    if (this.resume && performance.now() > this.resume) { this.resume = 0; this.cmd("playVideo"); }
    else if (this.resume && playing && performance.now() > this.held + 800) this.resume = 0; // relancé à la main
    if (segs && this.mode && this.goal == null && playing && !this.resume) {
      const end = segs[segs.length - 1][1] + (this.mode === "both" ? this.o.tail ?? 0 : 0);
      const out = t < segs[0][0] - 1 || t > end + 2;
      if (!out) this.entered = true;
      if (out) { if (this.entered) this.free(); }
      else if (this.next.length && t >= this.next[0][0]) {
        const [a, read] = this.next.shift()!, end = segs[this.seg][1] + 0.1, wait = read - ((this.next[0]?.[0] < end ? this.next[0][0] : end) - a) / 0.25;
        if (wait > 0.2) { this.held = performance.now(); this.resume = this.held + wait * 1000; this.cmd("pauseVideo"); }
      } else if (this.mode === "slow") { if (t > segs[this.seg][1] + 0.1) { if (this.seg < segs.length - 1) this.slow(this.seg + 1); else this.free(); } }
      else if (t > end + 0.1) { if (this.mode === "both") this.slow(); else this.free(); }
    }
    if (segs && !(Math.abs(t - this.shown) < 0.004 && this.mode === this.shownMode)) { this.shown = t; this.shownMode = this.mode; this.o.onTime(t, this.mode); }
    this.raf = requestAnimationFrame(this.tick);
  };
}
/** Passage mesuré le plus proche de l'instant t */
export const segmentAt = (segs: [number, number][], t: number) => {
  let k = 0, best = Infinity;
  segs.forEach(([a, b], i) => { const d = Math.max(a - t, t - b, 0); if (d < best) { best = d; k = i; } });
  return k;
};
