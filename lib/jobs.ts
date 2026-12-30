/**
 * Les jobs d'été : un métier par contre. L'humour est dans les textes (messages/, « jobs »), jamais dans les données.
 * `start` : départ du lecteur donné par Josselin, quand il précède le passage mesuré.
 * Les temps sont en secondes de la vidéo, moins `d0` (départ du lecteur tant que la vidéo n'est pas mesurée). `segs` : passages mesurés image par image ; absent tant que la vidéo n'est pas relevée.
 */
export type Curve = [t: number, m: number][];
export type Value =
  | { k: "len" | "kmh" | "s"; v: number; d?: number }
  | { k: "n"; v: number }
  | { k: "txt"; v: string };
/** Marge ou source affichée sous un chiffre : écart de mesure, ou clé de `jobs.m` */
export type Margin = { pm: Value } | { key: "sheet" | "clock" | "si" | "span" | "at" | "score" | "three" | "pass" | "line" | "lossPts" | "inPlay"; vars?: Record<string, string | number> };
export interface Fact { n: string; t?: string; v: Value; m: Margin; star?: true; pre?: "about" | "under"; at?: number; live?: (t: number) => number | null }
export interface Mark { at: number; key?: "attack" | "jump" | "hand" | "block" | "catch" | "floor"; name?: string; anchor?: "start" | "end"; wide?: true }
export interface Tracking { segs: [number, number][]; ball: Curve[]; feet: Curve[]; axis: [t: number, label: string, wide?: true][]; marks: Mark[]; top: number; before: Fact; blocks: number[]; gap?: Curve; rival?: string; note?: "noteDallas" }
export interface Job { id: JobId; video: string; d0: number; customers: string[]; score: [string, number, string, number]; quarter: number; clock: string; date: string; start?: number; rest: Fact; facts: Fact[]; track?: Tracking }
export type JobId = "videur" | "caissier" | "magasinier" | "depanneur" | "livreur";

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

export const JOBS: Job[] = [
  {
    id: "videur", video: "MOC89zOfk90", d0: 357, customers: ["Giannis Antetokounmpo"], score: ["Bucks", 124, "Spurs", 121], quarter: 4, clock: "0:27", date: "2024-01-04",
    rest: { n: "gDef", t: "gRest", v: len(5.5, 1), m: pm(len(0.3)) },
    facts: [
      { at: 1.2, n: "gSpeed", t: "gSpeed", v: { k: "kmh", v: 19 }, m: pm({ k: "kmh", v: 2 }), pre: "about" },
      { at: 1.75, n: "gDef", t: "gDef", v: len(5.5, 1), m: pm(len(0.3)), pre: "about", star: true, live: (t) => (t < 2.6 ? at(GROUND, t) : null) },
      { at: 2.62, n: "gReact", t: "gReact", v: sec(0.1, 1), m: S05, pre: "under" },
      { at: 2.8, n: "gJump", t: "gJump", v: sec(0.35, 2), m: S05, pre: "about", live: (t) => (t < 3.03 ? t - 2.69 : null) },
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
    id: "magasinier", video: "U8JaKm47DkI", d0: 115, customers: ["DaQuan Jeffries"], score: ["Hornets", 67, "Spurs", 57], quarter: 3, clock: "9:54", date: "2025-02-07", start: 115,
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
    id: "depanneur", video: "cRLtc0KcT48", d0: 86, customers: ["Anfernee Simons"], score: ["Trail Blazers", 9, "Spurs", 7], quarter: 1, clock: "8:53", date: "2024-01-26",
    rest: { n: "sRest", t: "sRest", v: sec(6), m: sheet },
    facts: [
      { n: "sErr", v: sec(6), m: { key: "span", vars: { a: "8:59", b: "8:53" } }, star: true },
      { n: "toBasket", v: sec(7), m: { key: "three", vars: { who: "Tre Jones" } } },
      { n: "sLead", v: txt("10-9"), m: { key: "at", vars: { t: "8:46" } } },
      { n: "result", v: txt("116-100"), m: { key: "line", vars: { p: 23, r: 12 } } },
    ],
  },
  {
    id: "livreur", video: "751Ze20Ud8w", d0: 0, customers: ["GG Jackson"], score: ["Grizzlies", 68, "Spurs", 66], quarter: 3, clock: "0:54", date: "2024-03-22",
    rest: { n: "jRest", t: "jRest", v: sec(6), m: sheet },
    facts: [
      { n: "jReb", v: sec(3), m: { key: "span", vars: { a: "0:54", b: "0:51" } } },
      { n: "jRest", v: sec(6), m: { key: "span", vars: { a: "0:54", b: "0:48" } }, star: true },
      { n: "jTie", v: txt("68-68"), m: { key: "pass", vars: { who: "Devin Vassell" } } },
      { n: "result", v: txt("97-99"), m: { key: "lossPts", vars: { p: 31 } } },
    ],
  },
];
/** Métiers dont le contre n'est pas encore choisi */
export const SOON = ["astronaute", "menuisier"] as const;
export const jobImage = (id: string) => `/images/jobs/${id}.svg`;
