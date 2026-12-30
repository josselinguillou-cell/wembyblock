import assert from "node:assert/strict";
import test from "node:test";
import { JOBS } from "../lib/jobs.ts";
import { JobPlayer, YT } from "../lib/jobPlayer.ts";

const READ = 4;
/** Vrai lecteur du site face à un faux YouTube : horloge simulée, ordres suivis après `lag` ms, ordres perdus au besoin. */
function run(job, { lag = 0, lose = () => false, act = (p) => p.real("both"), secs = 150 } = {}) {
  let clock = 0, raf = null, hear, sent = 0;
  const y = { t: job.start ?? 357, r: 1, s: 5 }, due = [], news = [], views = [], status = [];
  const real = globalThis.performance;
  Object.defineProperty(globalThis, "performance", { value: { now: () => clock }, configurable: true });
  Object.assign(globalThis, { requestAnimationFrame: (f) => { raf = f; return 1; }, cancelAnimationFrame() {}, addEventListener: (_, f) => { hear = f; }, removeEventListener() {} });
  const say = (info) => news.push(info);
  const win = { postMessage: (m) => { m = JSON.parse(m); if (m.event !== "command" || m.func === "addEventListener" || lose(m.func, sent++)) return; due.push([clock + lag, m]); } };
  const obey = ({ func, args }) => {
    if (func === "seekTo") { y.t = args[0]; y.s = 1; say({ playerState: 3 }); say({ playerState: 1, currentTime: y.t }); }
    if (func === "setPlaybackRate") { y.r = args[0]; say({ playbackRate: y.r }); }
    if (func === "pauseVideo") { y.s = 2; say({ playerState: 2, currentTime: y.t }); }
    if (func === "playVideo") { y.s = 1; say({ playerState: 1, currentTime: y.t }); }
  };
  const p = new JobPlayer({ frame: { contentWindow: win }, d0: job.d0, segs: job.track.segs, tail: job.tail, stops: () => job.facts.map((f) => ({ at: f.at, until: f.until, read: READ })), onView: (v) => views.push({ ...v, clock: clock / 1000 }), onStatus: (s) => status.push(s) });
  act(p);
  for (let k = 0; k < secs * 60; k++) {
    clock += 1000 / 60; if (y.s === 1) y.t += y.r / 60;
    while (due.length && due[0][0] <= clock) obey(due.shift()[1]);
    if (k % 15 === 0) say({ currentTime: y.t });
    while (news.length) hear({ origin: YT, source: win, data: { info: news.shift() } });
    raf();
  }
  p.stop(); Object.defineProperty(globalThis, "performance", { value: real, configurable: true });
  const first = views.flatMap((v, i) => (v.mode === "slow" && v.step >= 0 && views[i - 1]?.step !== v.step ? [v] : [])), over = views.find((v, i) => i && v.mode === null && views[i - 1].mode === "slow");
  return { y, views, status, first, over };
}

for (const lag of [0, 150, 700, 1500]) test(`ralenti : un chiffre à la fois, tous lus, puis arrêt (${lag} ms de retard)`, () => {
  for (const job of JOBS.filter((j) => j.track)) {
    const { y, views, status, first, over } = run(job, { lag });
    assert.ok(views.every((v) => v.mode !== "both" || v.step === -1), `${job.id} : aucun chiffre à vitesse réelle`);
    assert.deepEqual(first.map((v) => v.step), job.facts.map((_, n) => n), job.id);
    const ends = [...first.slice(1), over].map((v) => v.clock);
    first.forEach((v, n) => assert.ok(ends[n] - v.clock > READ - 0.1, `${job.id}, chiffre ${n + 1} : ${(ends[n] - v.clock).toFixed(1)} s`));
    assert.equal(status.at(-1), "done"); assert.equal(y.s, 2, `${job.id} : vidéo arrêtée à la fin`);
    assert.ok(y.t - job.d0 < job.track.segs.at(-1)[1] + 0.6, `${job.id} : ${y.t - job.d0}`);
  }
});

test("ralenti : un ordre perdu ne bloque pas la suite", () => {
  for (const job of JOBS.filter((j) => j.track)) {
    let n = 0; const { status, first } = run(job, { lag: 100, lose: (f) => /^(pause|play)Video$/.test(f) && n++ % 2 === 1 });
    assert.equal(first.length, 6, job.id); assert.equal(status.at(-1), "done", job.id);
  }
});

test("ralenti : une carte touchée affiche son propre chiffre d'abord", () => {
  for (const job of JOBS.filter((j) => j.track)) job.facts.forEach((_, n) => assert.equal(run(job, { act: (p) => p.fact(n), secs: 20 }).views.find((v) => v.mode === "slow").step, n));
});
