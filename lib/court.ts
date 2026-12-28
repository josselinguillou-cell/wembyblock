/** Demi-terrain NBA, en dixièmes de pied ; le panier est en (0, 0) */
export const COURT = "M-250 -52H250V298M-250 298V-52M-80 -52V138H80V-52M-60 -52V138M60 -52V138M-30 -7.5H30M-220 -52V89.5A237.5 237.5 0 0 0 220 89.5V-52M-40 -10V0A40 40 0 0 0 40 0V-10M-60 138A60 60 0 0 0 60 138A60 60 0 0 0 -60 138";
export const VIEW = "-252 -54 504 352";
/** Vue isométrique du sol, cadrée dans la même fenêtre */
export const ISO = [0.582, 0.336, -0.582, 0.336, 71, 81] as const;
export const isoPoint = (x: number, y: number, z = 0) => [ISO[0] * x + ISO[2] * y + ISO[4], ISO[1] * x + ISO[3] * y + ISO[5] - z * 0.67] as const;

const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
export const ramp = (t: number) => (t < 0.6 ? mix([18, 71, 74], [0, 178, 169], t / 0.6) : mix([0, 178, 169], [221, 255, 252], (t - 0.6) / 0.4));

const R = 11;
export const HEX = `M${[0, 1, 2, 3, 4, 5].map((i) => { const a = (Math.PI / 3) * i + Math.PI / 6; return `${(R * 0.97 * Math.cos(a)).toFixed(1)} ${(R * 0.97 * Math.sin(a)).toFixed(1)}`; }).join("L")}Z`;
export function hexbins(points: [number, number][]) {
  const dx = R * Math.sqrt(3), dy = R * 1.5, m = new Map<string, { x: number; y: number; n: number }>();
  for (const [x, y] of points) {
    let best = { d: Infinity, i: 0, j: 0 };
    const r0 = Math.round(y / dy);
    for (let j = r0 - 1; j <= r0 + 1; j++) {
      const o = j & 1 ? dx / 2 : 0, i = Math.round((x - o) / dx), d = (x - i * dx - o) ** 2 + (y - j * dy) ** 2;
      if (d < best.d) best = { d, i, j };
    }
    const k = `${best.i},${best.j}`, c = m.get(k) ?? { x: best.i * dx + (best.j & 1 ? dx / 2 : 0), y: best.j * dy, n: 0 };
    c.n++; m.set(k, c);
  }
  return [...m.values()];
}
