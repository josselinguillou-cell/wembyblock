/**
 * Fond animé du site : le terrain à domicile des Spurs, en perspective, où des tirs sont contrés.
 * Unités : dixièmes de pied, premier panier en (0, 0), second en (0, 836), hauteur en z.
 */
type V2 = [number, number];
type V3 = [number, number, number];
type Pt = V2 | V3;

const { PI, sin, cos, min, max, hypot, atan2, sqrt } = Math;
const clamp = (v: number, a: number, b: number) => max(a, min(b, v)), rnd = (a: number, b: number) => a + Math.random() * (b - a);
const arc = (x: number, y: number, r: number, a: number, b: number, n = 28) => Array.from({ length: n + 1 }, (_, i): V2 => { const t = a + ((b - a) * i) / n; return [x + r * cos(t), y + r * sin(t)]; });
const mirror = (l: V2[]) => l.map(([x, y]): V2 => [x, 836 - y]);
/** Segments courts : la perspective reste juste et rien ne casse au bord de l'écran. */
const split = (l: V2[]) => l.flatMap((b, i): V2[] => { if (!i) return [b]; const a = l[i - 1], n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / 30); return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n]); });

const INK = "#17161a", WHITE = "255,255,255", BLACK = "24,22,24", RIM = "255,120,20";
const COLORS = ["0,150,143", "226,38,92", "238,104,0"]; // sarcelle, rose, orange
const WOOD = ["226,190,138", "216,178,126", "232,198,148", "221,184,131"];

const corner = atan2(89.5, 220);
const FLOOR: V2[] = [[-250, -52], [250, -52], [250, 888], [-250, 888]], PAINT: V2[] = [[-80, -52], [80, -52], [80, 138], [-80, 138]];
const both = (l: V2[]) => [l, mirror(l)].map(split);
const WHITE_LINES = [split([...FLOOR, FLOOR[0]]), ...both([[-80, -52], [-80, 138], [80, 138], [80, -52]]), ...both(arc(0, 138, 60, 0, 2 * PI, 36)), ...both(arc(0, 0, 40, 0, PI, 16))];
// La ligne médiane s'interrompt autour de l'éperon.
const BLACK_LINES = [split([[-250, 418], [-64, 418]]), split([[86, 418], [250, 418]]), ...both([[-220, -52], ...arc(0, 0, 237.5, PI - corner, corner, 44), [220, -52]])];
const HOOPS = [0, 1].map((k) => { const f = (y: number) => (k ? 836 - y : y); return {
  frame: [[[-30, f(-12), 95], [30, f(-12), 95], [30, f(-12), 137], [-30, f(-12), 137], [-30, f(-12), 95]], [[-10, f(-12), 101], [10, f(-12), 101], [10, f(-12), 118], [-10, f(-12), 118], [-10, f(-12), 101]], [[0, f(-12), 95], [0, f(-52), 80], [0, f(-52), 0]]] as V3[][],
  rim: arc(0, f(0), 8.5, 0, 2 * PI, 20).map(([x, y]): V3 => [x, y, 100]),
}; });
/** Lattes : [x, y, longueur, teinte] */
const PLANKS = Array.from({ length: 20 }, (_, i) => { const out: [number, number, number, string][] = []; for (let y = -52, k = i * 7; y < 888; k++) { const l = min(150 + ((k * 53) % 110), 888 - y); out.push([-250 + i * 25, y, l, WOOD[(k * 31) % 4]]); y += l; } return out; }).flat();

/* Éperon (repère 1120 × 1330) et lettrage (1160 × 230), y vers le bas */
const spur = (l: V2[]) => l.map(([x, y]): V2 => [(x - 560) * 0.145, 418 - (y - 672) * 0.145]);
const SPUR = spur([[505, 75], [650, 75], [650, 325], [520, 552], [690, 552], [825, 315], [835, 200], [910, 75], [1045, 75], [1045, 320], [815, 732], [600, 732], [455, 905], [590, 905], [450, 1018], [560, 1150], [385, 1108], [338, 1275], [272, 1125], [115, 1168], [212, 1024], [75, 930], [245, 915], [235, 765], [335, 865], [385, 732], [268, 732], [238, 655], [430, 315], [442, 205]]);
const SPUR_GREY = ([
  [[530, 110], [597, 110], [560, 192], [490, 192]], [[477, 226], [537, 226], [537, 298], [471, 298]], [[930, 110], [990, 110], [955, 192], [887, 192]], [[875, 226], [935, 226], [931, 298], [868, 298]],
  [[455, 338], [520, 338], [387, 580], [718, 580], [850, 338], [917, 338], [755, 634], [570, 634], [355, 950], [460, 965], [395, 1016], [455, 1086], [358, 1068], [331, 1150], [300, 1072], [210, 1096], [260, 1020], [188, 963], [283, 958], [278, 882], [335, 945], [472, 634], [292, 634]],
] as V2[][]).map(spur);
const SPUR_HUB = spur(arc(310, 1008, 26, 0, 2 * PI, 16));
const S: V2[] = [[62, 0], [205, 0], [223, 32], [223, 60], [172, 60], [172, 40], [95, 40], [95, 90], [205, 90], [225, 125], [225, 192], [207, 224], [62, 224], [43, 192], [43, 164], [95, 164], [95, 186], [172, 186], [172, 130], [62, 130], [43, 96], [43, 32]];
const WORD: [V2[], V2[]?][] = [
  [S],
  [[[268, 0], [428, 0], [447, 32], [447, 125], [428, 156], [320, 156], [320, 224], [268, 224]], [[320, 40], [396, 40], [396, 117], [320, 117]]],
  [[[486, 0], [537, 0], [537, 186], [613, 186], [613, 0], [665, 0], [665, 192], [647, 224], [505, 224], [486, 192]]],
  [[[711, 0], [873, 0], [891, 32], [891, 105], [873, 126], [891, 146], [891, 224], [839, 224], [839, 148], [763, 148], [763, 224], [711, 224]], [[763, 40], [839, 40], [839, 108], [763, 108]]],
  [S.map(([x, y]): V2 => [x + 892, y])],
];
const LETTERS = [(x: number, y: number): V2 => [-30 - x * 0.185, -102 + y * 0.185], (x: number, y: number): V2 => [30 + x * 0.185, 938 - y * 0.185]].flatMap((put) => WORD.map(([a, hole]) => ({ a: a.map((p) => put(...p)), hole: hole?.map((p) => put(...p)) })));

/** Un tir : vol vers le panier, contre à `tc`, puis rebonds calculés d'avance [début, vitesse verticale, hauteur, fin] */
interface Shot { from: V2; y0: number; arch: number; tc: number; at: V3; v: V2; t: number; color: string; bounces: [number, number, number, number][]; end: number }
const FLIGHT = 1.5, G = 320, NEAR = 60;
function newShot(n: number, t: number): Shot {
  const far = n % 2, y0 = far ? 836 : 0, a = rnd(0.25, PI - 0.25), r = rnd(130, 250), x = cos(a) * r, y = y0 + (far ? -1 : 1) * sin(a) * r, p = rnd(0.34, 0.6), arch = rnd(60, 100), tc = p * FLIGHT;
  const at: V3 = [x * (1 - p), y + (y0 - y) * p, 70 + 30 * p + 4 * arch * p * (1 - p)], speed = rnd(150, 250), b = atan2(y - y0, x) + rnd(-0.7, 0.7), bounces: Shot["bounces"] = [];
  let start = tc, z = at[2], vz = -60;
  for (let i = 0; i < 4; i++) { const f = (vz + sqrt(vz * vz + 2 * G * z)) / G; bounces.push([start, vz, z, start + f]); vz = (G * f - vz) * 0.62; start += f; z = 0; }
  return { from: [x, y], y0, arch, tc, at, v: [cos(b) * speed, sin(b) * speed], t, color: COLORS[n % 3], bounces, end: start };
}
function ballAt(s: Shot, t: number): V3 {
  if (t < s.tc) { const p = t / FLIGHT; return [s.from[0] * (1 - p), s.from[1] + (s.y0 - s.from[1]) * p, 70 + 30 * p + 4 * s.arch * p * (1 - p)]; }
  const [start, vz, z] = s.bounces.find((b) => t < b[3]) ?? s.bounces[3], u = t - start, w = t - s.tc;
  return [s.at[0] + s.v[0] * w, s.at[1] + s.v[1] * w, max(0, z + vz * u - (G * u * u) / 2)];
}

/** Dessinateur lié à un canvas. `draw` : temps écoulé en secondes et défilement de la page en pixels. */
export function createFloor(g: CanvasRenderingContext2D) {
  let W = 0, H = 0, T = 0, shots: Shot[] = [], count = 0, due = 0;
  let cam = { ca: 1, sa: 0, far: 600, cy: 330, cp: 1, sp: 0, f: 1 };

  const view = (p: Pt): V3 => { const v = p[1] - cam.cy, z = p[2] ?? 0, d = p[0] * cam.sa + v * cam.ca; return [p[0] * cam.ca - v * cam.sa, d * cam.sp + z * cam.cp, cam.far + d * cam.cp - z * cam.sp]; };
  const screen = ([x, h, d]: V3): V3 => [W / 2 + (x * cam.f) / d, H / 2 - (h * cam.f) / d, d];
  const proj = (p: Pt) => { const r = view(p); return r[2] < NEAR ? null : screen(r); };
  const line = (l: Pt[], color: string, alpha: number, width: number) => {
    let a = proj(l[0]);
    for (const p of l.slice(1)) {
      const b = proj(p);
      if (a && b) { g.strokeStyle = `rgba(${color},${alpha * clamp(1.55 - a[2] / 900, 0.12, 1)})`; g.lineWidth = width * clamp(620 / a[2], 0.5, 2.2); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
      a = b;
    }
  };
  /** Polygone coupé au plan proche */
  const fill = (l: Pt[], style: string) => {
    const r = l.map(view), out: V3[] = [];
    r.forEach((b, i) => { const a = r[(i + r.length - 1) % r.length]; if (a[2] < NEAR !== b[2] < NEAR) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); } if (b[2] >= NEAR) out.push(b); });
    if (out.length < 3) return;
    g.fillStyle = style; g.beginPath(); for (const p of out) { const [x, y] = screen(p); g.lineTo(x, y); } g.fill();
  };
  const glow = (p: Pt, color: string, alpha: number, size: number, flat = 0.55) => {
    const c = proj(p); if (!c) return;
    const r = min((size * cam.f) / c[2], H * 0.3), d = g.createRadialGradient(0, 0, 0, 0, 0, r);
    d.addColorStop(0, `rgba(${color},${alpha})`); d.addColorStop(1, `rgba(${color},0)`);
    g.save(); g.translate(c[0], c[1]); g.scale(1, flat); g.fillStyle = d; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
  };

  function court() {
    fill([[-320, -118], [320, -118], [320, 954], [-320, 954]], "rgba(20,19,22,.95)");
    fill(FLOOR, "rgb(150,118,78)");
    for (const [x, y, l, c] of PLANKS) { const p = proj([x + 12, y + l / 2]); fill([[x, y], [x + 24, y], [x + 24, y + l - 1.5], [x, y + l - 1.5]], `rgba(${c},${(p ? clamp(1.35 - p[2] / 1000, 0.2, 0.9) : 0.9) * 0.9})`); }
    glow([0, 60], COLORS[0], 0.12, 330); glow([0, 776], COLORS[1], 0.13, 330); glow([0, 418], "255,214,150", 0.12, 330);
    for (const p of [PAINT, mirror(PAINT)]) fill(p, "rgba(22,21,24,.96)");
    fill(SPUR, INK); line([...SPUR, SPUR[0]], WHITE, 0.9, 2.4); for (const p of SPUR_GREY) fill(p, "#a9afb2"); fill(SPUR_HUB, INK);
    for (const { a, hole } of LETTERS) { fill(a, "rgba(244,246,248,.9)"); if (hole) fill(hole, INK); }
    for (const l of BLACK_LINES) line(l, BLACK, 0.85, 2);
    for (const l of WHITE_LINES) line(l, WHITE, 0.9, 2);
  }

  function shot(s: Shot) {
    const t = T - s.t, u = t - s.tc, fade = clamp((s.end - t) / 0.8, 0, 1), m = ballAt(s, t), shade = proj([m[0], m[1]]);
    if (shade) { const e = (9 * cam.f) / shade[2]; g.fillStyle = `rgba(0,0,0,${0.5 * fade})`; g.beginPath(); g.ellipse(shade[0], shade[1], e, e * 0.55, 0, 0, 7); g.fill(); }
    for (const b of s.bounces.slice(0, 3)) { const k = (t - b[3]) / 0.9; if (k > 0 && k < 1) { const q = ballAt(s, b[3]); line(arc(q[0], q[1], 6 + 34 * (1 - (1 - k) ** 2), 0, 2 * PI, 26), s.color, 0.9 * (1 - k), 2.2); } }
    // Mur de lumière du défenseur, puis éclat au point du contre
    const rise = clamp((u + 0.28) / 0.28, 0, 1), left = clamp(1 - u / 1.1, 0, 1), [cx, cy, cz] = s.at;
    if (rise && left) { const a = atan2(cy - s.from[1], cx - s.from[0]) + PI / 2, z = (cz + 12) * rise; for (const k of [26, 15.6, 6.5]) { const dx = cos(a) * k, dy = sin(a) * k; fill([[cx - dx, cy - dy, 0], [cx + dx, cy + dy, 0], [cx + dx, cy + dy, z], [cx - dx, cy - dy, z]], `rgba(${s.color},${0.17 * left})`); } }
    if (u > 0 && u < 0.7) { const k = 1 - u / 0.7, p = proj(s.at); glow(s.at, s.color, 0.85 * k, 60 + 50 * u, 1); if (p) { g.strokeStyle = `rgba(${s.color},${k})`; g.lineWidth = 3; g.beginPath(); g.arc(p[0], p[1], ((10 + 75 * (1 - k * k)) * cam.f) / p[2], 0, 7); g.stroke(); } }
    for (let i = 0; i < 16; i++) {
      const a = t - 0.5 * (1 - i / 16), b = a + 0.5 / 16, k = (i + 1) / 16; if (a < 0) continue;
      const A = proj(ballAt(s, a)), B = proj(ballAt(s, b)); if (!A || !B) continue;
      g.strokeStyle = `rgba(${b < s.tc ? RIM : s.color},${k * k * 0.75 * fade})`; g.lineWidth = k * min((7 * cam.f) / B[2], 24); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke();
    }
    const c = proj([m[0], m[1], m[2] + 5]); if (!c) return;
    const r = min((7 * cam.f) / c[2], 26), d = g.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r); d.addColorStop(0, "#ffb066"); d.addColorStop(1, "#c9560a");
    g.save(); g.globalAlpha = fade; g.translate(c[0], c[1]); g.fillStyle = d; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    g.rotate(t * 5); g.strokeStyle = "#2a1204"; g.lineWidth = r * 0.1; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.stroke(); g.restore();
  }

  return {
    resize(w: number, h: number, ratio: number) { W = w; H = h; g.canvas.width = Math.round(w * ratio); g.canvas.height = Math.round(h * ratio); g.setTransform(ratio, 0, 0, ratio, 0, 0); },
    draw(dt: number, scroll: number) {
      T += dt;
      const a = sin(T * 0.09) * 0.75 + 0.35 + scroll * 0.0002, p = 0.42 + sin(T * 0.08) * 0.05;
      cam = { ca: cos(a), sa: sin(a), far: W < 700 ? 684 : 600, cy: 330 + sin(T * 0.06) * 110, cp: cos(p), sp: sin(p), f: max(W * 0.72, H * 0.78) };
      if (dt && T >= due) { shots.push(newShot(count++, T)); due = T + rnd(1, 1.7); }
      shots = shots.filter((s) => T - s.t < s.end);
      g.clearRect(0, 0, W, H);
      court(); shots.forEach(shot);
      for (const { frame, rim } of HOOPS) { for (const l of frame) line(l, WHITE, 0.45, 1.4); line(rim, RIM, 0.9, 2.2); }
    },
  };
}
