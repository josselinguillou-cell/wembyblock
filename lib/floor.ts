/**
 * Fond animé du site : un parquet clair aux couleurs du site, en perspective, où des tirs sont contrés.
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
// La ligne médiane s'interrompt autour du logo.
const BLACK_LINES = [split([[-250, 418], [-80, 418]]), split([[80, 418], [250, 418]]), ...both([[-220, -52], ...arc(0, 0, 237.5, PI - corner, corner, 44), [220, -52]])];
const HOOPS = [0, 1].map((k) => { const f = (y: number) => (k ? 836 - y : y); return {
  frame: [[[-30, f(-12), 95], [30, f(-12), 95], [30, f(-12), 137], [-30, f(-12), 137], [-30, f(-12), 95]], [[-10, f(-12), 101], [10, f(-12), 101], [10, f(-12), 118], [-10, f(-12), 118], [-10, f(-12), 101]], [[0, f(-12), 95], [0, f(-52), 80], [0, f(-52), 0]]] as V3[][],
  rim: arc(0, f(0), 8.5, 0, 2 * PI, 20).map(([x, y]): V3 => [x, y, 100]),
}; });
/** Lattes : [x, y, longueur, teinte] */
const PLANKS = Array.from({ length: 20 }, (_, i) => { const out: [number, number, number, string][] = []; for (let y = -52, k = i * 7; y < 888; k++) { const l = min(150 + ((k * 53) % 110), 888 - y); out.push([-250 + i * 25, y, l, WOOD[(k * 31) % 4]]); y += l; } return out; }).flat();

/** Tracé SVG (commandes absolues M, L, C, Q, Z) découpé en contours de points */
function contours(d: string): V2[][] {
  const out: V2[][] = [];
  for (const [, cmd, args] of d.matchAll(/([MLCQ])([^MLCQZ]+)/g)) {
    const n = args.trim().split(/[ ,]+/).map(Number), pts = Array.from({ length: n.length / 2 }, (_, i): V2 => [n[2 * i], n[2 * i + 1]]);
    if (cmd === "M") { out.push(pts); continue; }
    const path = out[out.length - 1], step = { L: 1, Q: 2, C: 3 }[cmd as "L" | "Q" | "C"];
    for (let i = 0; i < pts.length; i += step) {
      const p = [path[path.length - 1], ...pts.slice(i, i + step)], parts = step === 1 ? 1 : 8;
      // Algorithme de De Casteljau : vaut pour une droite comme pour une courbe
      for (let k = 1; k <= parts; k++) { let q = p; while (q.length > 1) q = q.slice(1).map((b, m): V2 => [q[m][0] + ((b[0] - q[m][0]) * k) / parts, q[m][1] + ((b[1] - q[m][1]) * k) / parts]); path.push(q[0]); }
    }
  }
  return out;
}
/* Logo du site (app/icon.svg) dans un disque noir au centre, et « WEMBY » derrière chaque panier */
const DISC = arc(0, 418, 80, 0, 2 * PI, 48);
const LOGO = ([
  ["#ef426f", "M88.37 208.57L93.56 220.26L93.56 334.62L88.37 334.62ZM400.24 259.25L395.05 270.94L395.05 384L400.24 384Z"],
  ["#ff8200", "M111.76 259.25L116.95 270.94L116.95 384L111.76 384ZM423.63 208.57L418.44 220.26L418.44 334.62L423.63 334.62Z"],
  ["#00b2a9", "M135.15 309.93L140.35 321.62L140.35 421.04L135.15 421.04ZM376.85 309.93L371.65 321.62L371.65 421.04L376.85 421.04Z"],
  ["#fff", "M132.55 133.2L144.89 131.9L161.79 170.23L148.47 168.28ZM379.45 133.2L367.11 131.9L350.21 170.23L363.53 168.28Z"],
  ["#fff", "M154.64 109.81C113.06 116.3 81.22 131.25 81.22 150.74C81.22 155.29 83.17 159.19 85.77 163.09L187.78 383.35L209.22 383.35L227.74 348.26L256 409.99L284.26 348.26L302.78 383.35L324.22 383.35L426.23 163.09C428.83 159.19 430.78 155.29 430.78 150.74C430.78 131.25 398.94 116.3 357.36 109.81L350.86 130.6C379.45 134.5 403.49 142.29 409.99 150.09C393.75 166.34 328.77 176.73 256 176.73C183.23 176.73 118.25 166.34 102.01 150.09C108.51 142.29 132.55 134.5 161.14 130.6ZM118.25 181.93Q136.45 187.13 155.29 190.38L195.57 278.09L175.43 306.68ZM393.75 181.93Q375.55 187.13 356.71 190.38L316.43 278.09L336.57 306.68ZM176.73 193.62Q207.92 197.52 241.06 198.17L207.27 259.25ZM335.27 193.62Q304.08 197.52 270.94 198.17L304.73 259.25ZM204.02 297.58L184.53 324.87L199.47 358.01L217.02 324.22ZM307.98 297.58L327.47 324.87L312.53 358.01L294.98 324.22ZM256 208.57L216.37 279.39L227.74 303.43L244.95 270.94L267.05 270.94L284.26 303.43L295.63 279.39ZM256 296.28L238.46 328.12L256 364.51L273.54 328.12Z"],
  ["#00b2a9", "M175.43 90.96C209.22 89.02 236.51 109.81 240.41 143.59C202.72 148.14 175.43 126.05 175.43 90.96ZM336.57 90.96C302.78 89.02 275.49 109.81 271.59 143.59C309.28 148.14 336.57 126.05 336.57 90.96Z"],
] as const).map(([color, d]) => ({ color, shape: contours(d).map((l) => l.map(([x, y]): V2 => [(x - 256) * 0.335, 418 - (y - 250) * 0.335])) }));
const WORD = [
  "M0 0L54 0L72 138L100 40L150 40L178 138L196 0L250 0L216 224L154 224L125 122L96 224L34 224Z",
  "M284 0L450 0L450 48L338 48L338 88L434 88L434 134L338 134L338 176L450 176L450 224L284 224Z",
  "M484 0L542 0L600 96L658 0L716 0L716 224L662 224L662 92L618 164L582 164L538 92L538 224L484 224Z",
  "M750 0L906 0L930 26L930 86L908 110L932 134L932 198L908 224L750 224ZM804 46L804 88L876 88L876 46ZM804 132L804 178L878 178L878 132Z",
  "M950 0L1012 0L1060 88L1108 0L1170 0L1088 142L1088 224L1032 224L1032 142Z",
].map(contours);
const LETTERS = [(x: number, y: number): V2 => [-30 - x * 0.18, -102 + y * 0.185], (x: number, y: number): V2 => [30 + x * 0.18, 938 - y * 0.185]].flatMap((put) => WORD.map((letter) => letter.map((l) => l.map((p) => put(...p)))));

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
  /** Polygone coupé au plan proche, ajouté au tracé en cours */
  const trace = (l: Pt[]) => {
    const r = l.map(view), out: V3[] = [];
    r.forEach((b, i) => { const a = r[(i + r.length - 1) % r.length]; if (a[2] < NEAR !== b[2] < NEAR) { const t = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); } if (b[2] >= NEAR) out.push(b); });
    if (out.length < 3) return;
    out.forEach((p, i) => { const [x, y] = screen(p); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath();
  };
  /** Forme à plusieurs contours : ceux du dedans sont des trous. */
  const fillAll = (shape: Pt[][], style: string) => { g.fillStyle = style; g.beginPath(); shape.forEach(trace); g.fill("evenodd"); };
  const fill = (l: Pt[], style: string) => fillAll([l], style);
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
    fill(DISC, INK); line(DISC, WHITE, 0.9, 2.2); for (const { color, shape } of LOGO) fillAll(shape, color);
    for (const letter of LETTERS) fillAll(letter, "rgba(244,246,248,.9)");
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
