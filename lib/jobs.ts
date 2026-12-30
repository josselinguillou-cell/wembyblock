/**
 * Les jobs d'été : un métier par contre. L'humour est dans les textes (messages/, « jobs »), jamais dans les données.
 * `start` : départ du lecteur, quand il précède le passage mesuré.
 * Les temps sont en secondes de la vidéo, moins `d0` (départ du lecteur tant que la vidéo n'est pas mesurée). `segs` : passages mesurés image par image ; absent tant que la vidéo n'est pas relevée.
 */
export type Curve = [t: number, m: number][];
export type Value =
  | { k: "len" | "kmh" | "s"; v: number; d?: number }
  | { k: "n"; v: number }
  | { k: "txt"; v: string };
/** Marge ou source affichée sous un chiffre : écart de mesure, ou clé de `jobs.m` */
export type Margin = { pm: Value } | { key: "sheet" | "clock" | "si" | "span" | "score" | "line" | "lossPts" | "lossBlk" | "inPlay"; vars?: Record<string, string | number> };
export interface Fact { n: string; t?: string; v: Value; m: Margin; star?: true; pre?: "about" | "under"; at?: number; /** Valeur qui défile avec la vidéo, jusqu'à l'instant `until` */ live?: (t: number) => number; until?: number }
export interface Mark { at: number; key?: "attack" | "jump" | "hand" | "block" | "catch" | "shot" | "basket" | "peak" | "crowd" | "floor"; name?: string; anchor?: "start" | "end"; wide?: true }
export interface Tracking { segs: [number, number][]; ball: Curve[]; feet: Curve[]; axis: [t: number, label: string, wide?: true][]; marks: Mark[]; top: number; before: Fact; blocks: number[]; gap?: Curve; rival?: string; note?: "noteDallas" | "noteShot" | "noteFly" }
export interface Job { id: JobId; video: string; d0: number; customers: string[]; score: [string, number, string, number]; quarter: number; clock: string; date: string; start?: number; /** Secondes de plus à vitesse réelle avant le ralenti */ tail?: number; rest: Fact; facts: Fact[]; track?: Tracking }
export type JobId = "videur" | "caissier" | "magasinier" | "depanneur" | "livreur" | "menuisier" | "astronaute";

const len = (v: number, d = 2): Value => ({ k: "len", v, d }), sec = (v: number, d = 0): Value => ({ k: "s", v, d }), txt = (v: string): Value => ({ k: "txt", v }), n = (v: number): Value => ({ k: "n", v });
const pm = (v: Value): Margin => ({ pm: v }), sheet: Margin = { key: "sheet" }, CM15 = pm(len(0.15)), S05 = pm(sec(0.05, 2));

/** Valeur d'une courbe à l'instant t, par interpolation */
export const at = (c: Curve, t: number) => {
  if (t <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) if (t <= c[i][0]) { const [a, x] = c[i - 1], [b, y] = c[i]; return x + ((y - x) * (t - a)) / (b - a); }
  return c[c.length - 1][1];
};

/** Giannis : mètres défendus depuis t = 0,9, puis distance entre les deux joueurs */
const GROUND: Curve = [[0.9, 0], [1, 0.2], [1.2, 0.8], [1.4, 1.5], [1.6, 2.15], [1.8, 2.95], [2, 3.8], [2.2, 4.55], [2.4, 5.2], [2.6, 5.5]];
const GAP: Curve = [[0.4, 4.95], [0.6, 3.77], [0.8, 2.79], [1, 2.28], [1.2, 1.93], [1.4, 1.61], [1.6, 1.25], [1.8, 0.98], [2, 0.87], [2.2, 0.85], [2.4, 0.89], [2.6, 0.84], [2.8, 0.65], [3, 0.49], [3.2, 0.43], [3.4, 0.49], [3.6, 0.64], [3.8, 0.85], [4, 1.13], [4.2, 1.55], [4.3, 1.65]];

/** Anthony Black : mètres courus depuis t = 2,1, puis distance entre les deux joueurs */
const RUN: Curve = [[2.1, 0], [2.35, 0.82], [2.6, 1.77], [2.85, 2.8], [3.1, 3.94], [3.35, 5.13], [3.6, 6.38], [3.85, 7.79], [4.1, 9.25], [4.35, 10.78], [4.6, 12.39], [4.85, 14.06], [5.1, 15.83], [5.35, 17.62], [5.6, 19.07], [5.85, 20]];
const LATE: Curve = [[2.1, 2.15], [2.35, 2.68], [2.6, 2.81], [2.85, 2.96], [3.1, 3.22], [3.35, 3.51], [3.6, 3.79], [3.85, 3.93], [4.1, 3.9], [4.35, 3.88], [4.6, 3.73], [4.85, 3.28], [5.1, 2.53], [5.35, 1.84], [5.6, 1.38]];

export const JOBS: Job[] = [
  {
    id: "videur", video: "MOC89zOfk90", d0: 357, customers: ["Giannis Antetokounmpo"], score: ["Bucks", 124, "Spurs", 121], quarter: 4, clock: "0:27", date: "2024-01-04", tail: 3,
    rest: { n: "gDef", t: "gRest", v: len(5.5, 1), m: pm(len(0.3)), pre: "about" },
    facts: [
      { at: 1.2, n: "gSpeed", t: "gSpeed", v: { k: "kmh", v: 19 }, m: pm({ k: "kmh", v: 2 }), pre: "about" },
      { at: 1.75, n: "gDef", t: "gDef", v: len(5.5, 1), m: pm(len(0.3)), pre: "about", star: true, live: (t) => at(GROUND, t), until: 2.6 },
      { at: 2.62, n: "gReact", t: "gReact", v: sec(0.1, 1), m: S05, pre: "under" },
      { at: 2.8, n: "gJump", t: "gJump", v: sec(0.35, 2), m: S05, pre: "about", live: (t) => t - 2.69, until: 3.03 },
      { at: 3.03, n: "gHeight", t: "gHeight", v: len(3.3), m: CM15, pre: "about" },
      { at: 3.4, n: "gLift", t: "gLift", v: len(0.5), m: CM15, pre: "about" },
    ],
    track: {
      segs: [[0.4, 4.3]], top: 3.6, blocks: [3.03], gap: GAP, rival: "Giannis",
      before: { n: "gBefore", t: "gBefore", v: sec(24), m: { key: "clock" } },
      ball: [[[0.4, 0.78], [0.48, 0.5], [0.56, 0.12], [0.63, 0.45], [0.72, 0.8], [0.8, 0.95], [0.9, 0.97], [1, 1.02], [1.08, 0.98], [1.17, 0.58], [1.25, 0.12], [1.33, 0.5], [1.42, 0.85], [1.5, 1.08], [1.6, 1.18], [1.68, 1], [1.76, 0.55], [1.82, 0.12], [1.89, 0.52], [2, 0.98], [2.1, 1.1], [2.2, 1.04], [2.3, 0.98], [2.4, 1.05], [2.5, 1.52], [2.6, 2.05], [2.65, 2.24], [2.7, 2.55], [2.75, 2.74], [2.8, 2.98], [2.85, 3.1], [2.9, 3.22], [2.95, 3.28], [3, 3.31], [3.03, 3.32], [3.07, 3.23], [3.11, 3.13], [3.16, 2.98], [3.2, 2.84], [3.25, 2.64], [3.3, 2.42], [3.36, 2.13], [3.42, 1.79], [3.48, 1.43], [3.55, 0.95], [3.61, 0.51], [3.659, 0.12], [3.72, 0.5], [3.79, 0.85], [3.86, 1.08], [4, 1.2], [4.15, 1.12], [4.3, 1.05]]],
      feet: [[[0.4, 0], [2.66, 0], [2.7, 0.03], [2.75, 0.1], [2.8, 0.2], [2.85, 0.31], [2.9, 0.39], [2.95, 0.45], [3, 0.48], [3.05, 0.49], [3.1, 0.48], [3.15, 0.45], [3.2, 0.38], [3.25, 0.28], [3.3, 0.18], [3.35, 0.05], [3.38, 0], [4.3, 0]]],
      axis: [[1, "5:58"], [2, "5:59"], [3, "6:00"], [4, "6:01"]],
      marks: [{ at: 1, key: "attack" }, { at: 2.69, key: "jump", anchor: "end" }, { at: 3.03, key: "block", anchor: "start" }, { at: 3.66, key: "floor", anchor: "start", wide: true }],
    },
  },
  {
    id: "caissier", video: "niezTcwlzL8", d0: 270, customers: ["Cooper Flagg", "P.J. Washington", "Daniel Gafford"], score: ["Spurs", 56, "Mavericks", 48], quarter: 2, clock: "3:51", date: "2026-11-04",
    rest: { n: "dRest", t: "dRest", v: n(3), m: { key: "inPlay" } },
    facts: [
      { at: 8.19, n: "d1", t: "d1", v: len(3.4), m: CM15, pre: "about" },
      { at: 19.64, n: "d2", t: "d2", v: len(3.3), m: CM15, pre: "about" },
      { at: 20.1, n: "dGap", t: "dGap", v: sec(7), m: sheet },
      { at: 23, n: "d3", t: "d3", v: len(3.2), m: CM15, pre: "about" },
      { at: 23.45, n: "dLift", t: "dLift", v: len(0.1), m: CM15, pre: "about" },
      { at: 24, n: "dAll", t: "dAll", v: sec(13), m: sheet, star: true },
    ],
    track: {
      segs: [[7.1, 9.35], [17.9, 20.45], [21.7, 24.8]], top: 4.4, blocks: [8.19, 19.64, 23], note: "noteDallas",
      before: { n: "dBefore", t: "dBefore", v: n(0), m: sheet },
      ball: [[[7.1, 0.9], [7.2, 1.1], [7.3, 1.05], [7.45, 1.35], [7.6, 2.05], [7.8, 2.58], [7.9, 2.8], [7.95, 2.87], [8.03, 3.07], [8.1, 3.26], [8.19, 3.4], [8.3, 3.66], [8.4, 3.86], [8.52, 3.96], [8.62, 3.94], [8.72, 3.81], [8.82, 3.59], [8.92, 3.27], [9.02, 2.85], [9.12, 2.34], [9.22, 1.72], [9.35, 0.9]], [[17.9, 0.9], [18.2, 0.45], [18.3, 0.65], [18.5, 0.45], [18.7, 0.95], [18.85, 1.15], [19.0, 1.5], [19.2, 2.05], [19.3, 2.24], [19.35, 2.36], [19.45, 2.64], [19.5, 2.86], [19.57, 3.13], [19.64, 3.32], [19.7, 3.49], [19.8, 3.81], [19.9, 4.03], [20, 4.15], [20.1, 4.18], [20.2, 4.1], [20.3, 3.93], [20.45, 3.45]], [[21.7, 0.9], [21.8, 1.07], [22.1, 1.2], [22.4, 0.95], [22.6, 1.8], [22.75, 2.64], [22.85, 3.0], [22.95, 3.18], [23, 3.22], [23.05, 3.2], [23.1, 3.12], [23.2, 2.9], [23.3, 2.58], [23.4, 2.17], [23.5, 1.5], [23.62, 0.13], [23.8, 1.62], [23.9, 2.03], [24, 2.35], [24.1, 2.57], [24.2, 2.69], [24.3, 2.71], [24.4, 2.64], [24.5, 2.46], [24.6, 2.19], [24.7, 1.8], [24.8, 1.45]]],
      feet: [[[7.1, 0], [7.9, 0], [7.95, 0.06], [8.03, 0.2], [8.1, 0.33], [8.19, 0.42], [8.24, 0.45], [8.32, 0.46], [8.42, 0.34], [8.55, 0.1], [8.6, 0], [9.35, 0]], [[17.9, 0], [19.47, 0], [19.55, 0.18], [19.64, 0.36], [19.69, 0.42], [19.78, 0.46], [19.88, 0.38], [19.98, 0.2], [20.06, 0], [20.45, 0]], [[21.7, 0], [22.82, 0], [22.87, 0.05], [23, 0.1], [23.05, 0.1], [23.15, 0.04], [23.2, 0], [24.8, 0]]],
      axis: [[8, "4:38"], [9, "4:39", true], [19, "4:49"], [20, "4:50", true], [22, "4:52", true], [23, "4:53"], [24, "4:54", true]],
      marks: [{ at: 8.19, name: "Flagg" }, { at: 19.64, name: "Washington" }, { at: 23, name: "Gafford" }],
    },
  },
  {
    id: "magasinier", video: "U8JaKm47DkI", d0: 115, customers: ["DaQuan Jeffries"], score: ["Hornets", 67, "Spurs", 57], quarter: 3, clock: "9:54", date: "2025-02-07", start: 115, tail: 11,
    rest: { n: "kRest", t: "kRest", v: len(0), m: { key: "si" } },
    facts: [
      { at: 2.37, n: "gLift", t: "kLift", v: len(0), m: { key: "si" }, star: true },
      { at: 2.57, n: "kTop", t: "kTop", v: len(3.05), m: CM15, pre: "about" },
      { at: 2.77, n: "kHold", t: "kHold", v: sec(0.4, 1), m: S05, pre: "about" },
      { at: 2.95, n: "kJump", t: "kJump", v: len(0.4), m: CM15, pre: "about" },
      { at: 3.24, n: "kCatch", t: "kCatch", v: sec(0.9, 1), m: S05, pre: "about" },
      { at: 3.6, n: "toBasket", v: sec(10), m: { key: "score", vars: { who: "Harrison Barnes", score: "59-67" } } },
    ],
    track: {
      segs: [[1.5, 3.9]], top: 3.6, blocks: [2.57], rival: "Jeffries",
      gap: [[1.5, 3.55], [1.67, 3.3], [1.8, 2.95], [1.94, 2.55], [2.07, 2.1], [2.2, 1.55], [2.3, 1.25], [2.4, 1.05], [2.6, 0.7], [2.8, 0.4], [3.1, 0.7], [3.4, 0.8], [3.9, 0.95]],
      before: { n: "kBefore", t: "kBefore", v: len(3.5, 1), m: pm(len(0.3)), pre: "about" },
      ball: [[[1.5, 0.12], [1.6, 0.42], [1.67, 0.66], [1.74, 0.77], [1.8, 0.88], [1.94, 0.88], [2, 0.91], [2.07, 1.05], [2.14, 1.42], [2.2, 1.82], [2.27, 2.08], [2.3, 2.25], [2.34, 2.41], [2.37, 2.55], [2.4, 2.64], [2.44, 2.72], [2.47, 2.83], [2.5, 2.92], [2.54, 3.01], [2.57, 3.04], [2.6, 3.05], [2.67, 3.05], [2.7, 3.03], [2.8, 2.99], [2.84, 2.97], [2.87, 2.9], [2.9, 2.82], [2.94, 2.76], [2.97, 2.65], [3, 2.55], [3.04, 2.43], [3.07, 2.38], [3.1, 2.27], [3.14, 2.24], [3.17, 2.18], [3.2, 2.09], [3.24, 2.02], [3.27, 1.96], [3.34, 1.87], [3.8, 1.82], [3.9, 1.6]]],
      feet: [[[1.5, 0], [3.9, 0]]],
      axis: [[2, "1:57"], [3, "1:58"]],
      marks: [{ at: 2.37, key: "hand", anchor: "end" }, { at: 2.57, key: "block", anchor: "start" }, { at: 3.24, key: "catch", anchor: "start" }],
    },
  },
  {
    id: "depanneur", video: "wwC8HY__AZY", d0: 225, customers: ["Anthony Black"], score: ["Spurs", 43, "Magic", 40], quarter: 2, clock: "7:02", date: "2026-02-01", start: 226, tail: 3,
    rest: { n: "bRun", t: "bRest", v: len(20, 0), m: pm(len(1, 0)), pre: "about" },
    facts: [
      { at: 2.3, n: "bGap", t: "bGap", v: len(4, 0), m: pm(len(0.3)), pre: "about", live: (t) => at(LATE, t), until: 3.8 },
      { at: 4.1, n: "bRun", t: "bRun", v: len(20, 0), m: pm(len(1, 0)), pre: "about", star: true, live: (t) => at(RUN, t), until: 5.6 },
      { at: 5.62, n: "bSpeed", t: "bSpeed", v: { k: "kmh", v: 25 }, m: pm({ k: "kmh", v: 2 }), pre: "about" },
      { at: 6.17, n: "gHeight", t: "gHeight", v: len(3.6), m: CM15, pre: "about" },
      { at: 6.45, n: "gLift", t: "gLift", v: len(0.55), m: CM15, pre: "about" },
      { at: 6.9, n: "result", v: txt("112-103"), m: { key: "line", vars: { p: 25, r: 8 } } },
    ],
    track: {
      segs: [[1.86, 7.3]], top: 4, blocks: [6.17], gap: LATE, rival: "Black",
      before: { n: "bBefore", t: "bBefore", v: sec(4), m: { key: "span", vars: { a: "7:06", b: "7:02" } } },
      ball: [[[1.86, 2.91], [1.95, 2.73], [2.04, 2.47], [2.13, 2.13], [2.22, 1.71], [2.3, 1.27], [2.4, 1.22], [2.49, 1.19], [2.58, 1.16], [2.67, 1.1], [2.76, 0.98], [2.85, 0.75], [2.94, 0.4], [3.03, 0.25], [3.12, 0.62], [3.21, 0.9], [3.3, 1.07], [3.39, 1.12], [3.48, 1.09], [3.57, 0.97], [3.66, 0.72], [3.75, 0.36], [3.84, 0.3], [3.93, 0.66], [4.02, 0.92], [4.11, 1.04], [4.2, 1.02], [4.29, 0.89], [4.38, 0.63], [4.47, 0.25], [4.56, 0.38], [4.65, 0.7], [4.74, 0.9], [4.83, 0.95], [4.92, 0.95], [5.01, 0.89], [5.1, 0.92], [5.19, 1.06], [5.28, 1.35], [5.37, 1.76], [5.46, 2.15], [5.55, 2.47], [5.64, 2.73], [5.73, 2.94], [5.82, 3.12], [5.91, 3.32], [6, 3.48], [6.09, 3.58], [6.17, 3.62], [6.27, 3.62], [6.45, 3.29], [6.8, 1.8], [7.03, 0.12], [7.3, 1.42]]],
      feet: [[[1.86, 0], [5.85, 0], [5.9, 0.08], [5.95, 0.21], [6, 0.31], [6.05, 0.41], [6.1, 0.47], [6.15, 0.51], [6.2, 0.535], [6.25, 0.55], [6.3, 0.54], [6.35, 0.5], [6.4, 0.41], [6.45, 0.27], [6.5, 0.19], [6.55, 0.075], [6.6, 0], [7.3, 0]]],
      axis: [[2, "3:47"], [3, "3:48"], [4, "3:49"], [5, "3:50"], [6, "3:51"], [7, "3:52"]],
      marks: [{ at: 5.85, key: "jump", anchor: "end" }, { at: 6.17, key: "block", anchor: "start" }, { at: 7.03, key: "floor", wide: true }],
    },
  },
  {
    id: "livreur", video: "wpm3EWLvsdQ", d0: 0, customers: ["Noah Clowney", "Terance Mann"], score: ["Spurs", 66, "Nets", 48], quarter: 2, clock: "0:37", date: "2025-10-26", start: 5, tail: 5,
    rest: { n: "nAll", t: "nRest", v: sec(13.5, 1), m: S05, pre: "about" },
    facts: [
      { at: 7.14, n: "n1", t: "n1", v: len(3.6), m: CM15, pre: "about" },
      { at: 8.86, n: "n2", t: "n2", v: len(3.2), m: CM15, pre: "about" },
      { at: 9.16, n: "nGap", t: "nGap", v: sec(1.7, 1), m: S05, pre: "about" },
      { at: 19.25, n: "nShot", t: "nShot", v: len(9, 0), m: pm(len(0.5)), pre: "about" },
      { at: 20.6, n: "nAll", t: "nAll", v: sec(13.5, 1), m: S05, pre: "about", star: true },
      { at: 20.95, n: "result", v: txt("118-107"), m: { key: "line", vars: { p: 31, r: 14 } } },
    ],
    track: {
      segs: [[6.4, 9.5], [18.6, 21.25]], top: 5.4, blocks: [7.14, 8.86], note: "noteShot",
      before: { n: "nBefore", t: "nBefore", v: txt("66-48"), m: sheet },
      ball: [[[6.4, 1.35], [6.5, 1.77], [6.6, 2.1], [6.67, 2.3], [6.74, 2.57], [6.8, 2.82], [6.87, 3.08], [6.94, 3.24], [7, 3.38], [7.07, 3.45], [7.14, 3.58], [7.2, 3.6], [7.27, 3.58], [7.34, 3.48], [7.4, 3.36], [7.5, 3.05], [7.6, 2.66], [7.7, 2.3], [7.8, 2.05], [7.9, 1.8], [8, 1.5], [8.2, 1.3], [8.4, 1.65], [8.47, 2.07], [8.5, 2.25], [8.54, 2.5], [8.6, 2.7], [8.67, 2.86], [8.7, 2.96], [8.74, 3.07], [8.8, 3.15], [8.87, 3.22], [8.94, 3.34], [9, 3.5], [9.07, 3.58], [9.2, 3.65], [9.27, 3.66], [9.34, 3.62], [9.4, 3.55], [9.5, 3.35]], [[18.6, 0.95], [18.7, 0.95], [18.8, 1.4], [18.9, 1.9], [19, 2.2], [19.07, 2.35], [19.14, 2.55], [19.2, 2.78], [19.25, 2.9], [19.4, 3.73], [19.55, 4.4], [19.7, 4.86], [19.85, 5.1], [20, 5.13], [20.1, 5.02], [20.2, 4.82], [20.3, 4.5], [20.4, 4.1], [20.47, 3.77], [20.54, 3.4], [20.6, 3.05], [20.67, 2.82], [20.74, 2.52], [20.8, 2.26], [20.87, 1.92], [20.94, 1.54], [21, 1.18], [21.07, 0.7], [21.14, 0.13], [21.2, 0.4], [21.25, 0.6]]],
      feet: [[[6.4, 0], [6.9, 0], [6.94, 0.1], [7, 0.24], [7.07, 0.35], [7.14, 0.4], [7.2, 0.4], [7.27, 0.35], [7.34, 0.27], [7.4, 0.16], [7.47, 0], [8.7, 0], [8.74, 0.09], [8.8, 0.22], [8.87, 0.32], [8.94, 0.37], [9, 0.37], [9.07, 0.32], [9.14, 0.22], [9.2, 0.1], [9.25, 0], [9.5, 0]], [[18.6, 0], [19.05, 0], [19.2, 0.08], [19.3, 0.08], [19.42, 0], [21.25, 0]]],
      axis: [[7, "0:07"], [8, "0:08"], [9, "0:09"], [19, "0:19"], [20, "0:20"]],
      marks: [{ at: 7.14, name: "Clowney" }, { at: 8.86, name: "Mann" }, { at: 19.25, key: "shot" }, { at: 20.6, key: "basket" }],
    },
  },
  {
    id: "menuisier", video: "GPbczl2HdXo", d0: 340, customers: ["Jimmy Butler"], score: ["Spurs", 108, "Warriors", 107], quarter: 4, clock: "0:32", date: "2025-11-14", start: 340, tail: 5,
    rest: { n: "mBoard", t: "mRest", v: sec(0.1, 1), m: S05, pre: "under" },
    facts: [
      { at: 3.04, n: "gJump", t: "gJump", v: sec(0.2, 1), m: S05, pre: "about" },
      { at: 3.24, n: "gHeight", t: "mHeight", v: len(3.1), m: CM15, pre: "about" },
      { at: 3.34, n: "mBoard", t: "mBoard", v: sec(0.1, 1), m: S05, pre: "under", star: true },
      { at: 3.5, n: "gLift", t: "gLift", v: len(0.25), m: CM15, pre: "about" },
      { at: 3.7, n: "mFox", t: "mFox", v: sec(0.5, 1), m: S05, pre: "about" },
      { at: 4.3, n: "result", v: txt("108-109"), m: { key: "lossPts", vars: { p: 26 } } },
    ],
    track: {
      segs: [[2.6, 4.9]], top: 3.6, blocks: [3.24],
      before: { n: "mBefore", t: "mBefore", v: sec(1.3, 1), m: S05, pre: "about" },
      ball: [[[2.6, 1.05], [2.7, 1.43], [2.8, 2.25], [2.87, 2.5], [2.94, 2.56], [3, 2.65], [3.07, 2.78], [3.1, 2.85], [3.14, 3.02], [3.17, 3.09], [3.2, 3.12], [3.24, 3.12], [3.27, 3.08], [3.3, 2.95], [3.34, 2.84], [3.4, 2.66], [3.44, 2.53], [3.47, 2.41], [3.5, 2.26], [3.54, 2.08], [3.57, 1.95], [3.6, 1.77], [3.7, 1.15], [3.85, 1.1], [4.15, 1.25], [4.25, 1.3], [4.35, 1.25], [4.45, 0.95], [4.55, 0.75], [4.65, 0.8], [4.75, 1], [4.9, 1.1]]],
      feet: [[[2.6, 0], [3.04, 0], [3.07, 0.05], [3.14, 0.21], [3.2, 0.26], [3.27, 0.26], [3.34, 0.2], [3.4, 0.08], [3.44, 0], [4.9, 0]]],
      axis: [[3, "5:43"], [4, "5:44"]],
      marks: [{ at: 3.04, key: "jump", anchor: "end" }, { at: 3.24, key: "block", anchor: "start" }, { at: 3.7, key: "catch" }],
    },
  },
  {
    id: "astronaute", video: "WYhUADtburY", d0: 40, customers: ["Chet Holmgren"], score: ["Thunder", 46, "Spurs", 33], quarter: 2, clock: "6:41", date: "2026-10-20", start: 39, tail: 8.3,
    rest: { n: "aFly", t: "aRest", v: len(6.5, 1), m: pm(len(0.5)), pre: "about" },
    facts: [
      { at: 2.01, n: "gHeight", t: "aHeight", v: len(3.1), m: CM15, pre: "about" },
      { at: 2.1, n: "aSpeed", t: "aSpeed", v: { k: "kmh", v: 27 }, m: pm({ k: "kmh", v: 3 }), pre: "about" },
      { at: 2.2, n: "gLift", t: "aLift", v: len(0.4), m: CM15, pre: "about" },
      { at: 2.4, n: "aTop", t: "aTop", v: len(3.7), m: CM15, pre: "about" },
      { at: 3.13, n: "aFly", t: "aFly", v: len(6.5, 1), m: pm(len(0.5)), pre: "about", star: true },
      { at: 3.3, n: "result", v: txt("104-116"), m: { key: "lossBlk", vars: { n: 6 } } },
    ],
    track: {
      segs: [[1.3, 3.5]], top: 4.2, blocks: [2.01], note: "noteFly",
      before: { n: "aBefore", t: "aBefore", v: sec(23), m: { key: "span", vars: { a: "7:04", b: "6:41" } } },
      ball: [[[1.3, 0.92], [1.35, 1.26], [1.4, 1.55], [1.45, 1.78], [1.5, 1.94], [1.55, 2.08], [1.6, 2.28], [1.65, 2.38], [1.7, 2.48], [1.75, 2.57], [1.8, 2.66], [1.87, 2.77], [1.93, 2.91], [1.97, 3.01], [2, 3.08], [2.05, 3.13], [2.1, 3.24], [2.15, 3.37], [2.2, 3.48], [2.25, 3.57], [2.3, 3.63], [2.35, 3.67], [2.4, 3.68], [2.45, 3.66], [2.5, 3.62], [2.55, 3.56], [2.6, 3.48], [2.65, 3.37], [2.7, 3.23], [2.75, 3.07], [2.8, 2.89], [2.85, 2.69], [2.9, 2.46], [2.95, 2.21], [3, 1.94], [3.05, 1.64], [3.1, 1.32], [3.13, 1.12], [3.2, 0.72], [3.25, 0.54], [3.3, 0.55], [3.5, 0.55]]],
      feet: [[[1.3, 0], [1.87, 0], [1.91, 0.1], [1.95, 0.19], [1.99, 0.26], [2.03, 0.31], [2.07, 0.35], [2.11, 0.38], [2.15, 0.385], [2.19, 0.38], [2.23, 0.35], [2.27, 0.31], [2.31, 0.26], [2.35, 0.19], [2.39, 0.1], [2.43, 0], [3.5, 0]]],
      axis: [[2, "0:42"], [3, "0:43"]],
      marks: [{ at: 2.01, key: "block", anchor: "end" }, { at: 2.4, key: "peak", anchor: "start" }, { at: 3.13, key: "crowd" }],
    },
  },
];
export const jobImage = (id: string) => `/images/jobs/${id}.svg`;
