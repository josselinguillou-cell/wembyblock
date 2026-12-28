/** Effets sonores de l'analyseur, entièrement synthétisés. À créer pendant un clic : les navigateurs refusent le son sinon. */
export class BlockAudio {
  private ctx = new AudioContext();
  private out = this.ctx.createGain();
  private live = new Set<AudioScheduledSourceNode>();

  constructor() {
    const limit = this.ctx.createDynamicsCompressor();
    this.out.gain.value = 0.5;
    this.out.connect(limit).connect(this.ctx.destination);
  }

  resume() { void this.ctx.resume(); }

  private tone(type: OscillatorType, from: number, to: number, length: number, volume: number, at = 0) {
    const t = this.ctx.currentTime + at, osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + Math.min(0.015, length / 4));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(this.out);
    this.play(osc, t, length);
  }

  private play(node: AudioScheduledSourceNode, t: number, length: number) {
    this.live.add(node);
    node.onended = () => { this.live.delete(node); node.disconnect(); };
    node.start(t);
    node.stop(t + length + 0.02);
  }

  /** Balayage radar pendant la course ; `seconds` : durée réelle, plus longue au ralenti */
  sweep(seconds: number, speed: number) {
    const pitch = speed < 1 ? 0.6 : 1, pings = 5;
    this.tone("sine", 170 * pitch, 620 * pitch, seconds, 0.12);
    for (let i = 0; i < pings; i++) this.tone("sine", 1250 * pitch, 820 * pitch, 0.16, 0.14, (seconds * i) / pings);
  }

  /** Impact métallique : partiels inharmoniques et souffle bref */
  hit(speed: number) {
    const pitch = speed < 1 ? 0.55 : 1, length = speed < 1 ? 1.9 : 0.8;
    [[196, 0.4], [523, 0.22], [811, 0.18], [1307, 0.12], [2113, 0.08]].forEach(([f, v]) => this.tone("triangle", f * pitch, f * pitch * 0.97, length, v));
    this.tone("sine", 120 * pitch, 42 * pitch, 0.32, 0.7);
    const n = Math.floor(this.ctx.sampleRate * 0.12), buffer = this.ctx.createBuffer(1, n, this.ctx.sampleRate), noise = this.ctx.createBufferSource(), gain = this.ctx.createGain();
    buffer.getChannelData(0).forEach((_, i, a) => { a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; });
    noise.buffer = buffer;
    gain.gain.value = 0.35;
    noise.connect(gain).connect(this.out);
    this.play(noise, this.ctx.currentTime, 0.12);
  }

  /** Clic numérique des jauges */
  tick(speed: number) { this.tone("square", speed < 1 ? 900 : 1700, speed < 1 ? 700 : 1300, 0.03, 0.07); }

  stop() {
    for (const n of this.live) { try { n.stop(); } catch { /* déjà arrêté */ } }
  }

  close() { this.stop(); void this.ctx.close(); }
}
