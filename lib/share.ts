import { COURT } from "./court";
import { fr, key, pl, sn, day, POS, surname } from "./format";
import { site } from "./site";
import { clipsOf, type duels, span, tone, victimRows } from "./stats";
import type { WembyData } from "./types";

export type Card =
  | { type: "player"; d: WembyData; id: number }
  | { type: "duel"; d: WembyData; duel: ReturnType<typeof duels>[number]; until: number }
  | { type: "sim"; d: WembyData; title: string; code: string; when: string; minutes: number; foul: boolean; total: number; three: number; top: { name: string; pct: number }[] };

const DISP = '"Oswald Variable", Oswald, "Arial Narrow", sans-serif', SANS = '"Inter Variable", Inter, system-ui, sans-serif', MONO = '"JetBrains Mono Variable", "JetBrains Mono", monospace';
const C = { bg: "#090B0E", line: "#222834", ink: "#F8FAFC", mut: "#98A4B3", teal: "#00B2A9", rose: "#EF426F", orange: "#FF8200", sil: "#C4CED4" };
interface Txt { f?: string; w?: number; c?: string; right?: boolean; max?: number }

/** Dessine une carte 1080 × 1350 (format 4:5, X et Instagram) */
export async function draw(card: Card): Promise<{ name: string; blob: Blob }> {
  await Promise.all([`700 100px ${DISP}`, `500 60px ${DISP}`, `400 30px ${SANS}`, `600 30px ${SANS}`, `500 40px ${MONO}`].map((f) => document.fonts.load(f))).catch(() => {});
  const cv = document.createElement("canvas");
  cv.width = 1080; cv.height = 1350;
  const c = cv.getContext("2d")! as CanvasRenderingContext2D & { wordSpacing?: string }, M = 72, R = 1008, W = R - M;
  const text = (t: string, x: number, y: number, px: number, o: Txt = {}) => {
    c.textAlign = o.right ? "right" : "left"; c.fillStyle = o.c ?? C.ink;
    let z = px;
    c.wordSpacing = o.f === MONO ? "-10px" : "0px";
    do c.font = `${o.w ?? 600} ${z}px ${o.f ?? DISP}`; while (c.measureText(t).width > (o.max ?? W) && (z -= 2) > 16);
    c.fillText(t, x, y);
    return c.measureText(t).width;
  };
  const bar = (x: number, y: number, w: number, h: number, f: string) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, Math.max(0, w), h, Math.min(8, h / 2)); c.fill(); };
  const small: Txt = { f: SANS, w: 400, c: C.mut };
  c.fillStyle = C.bg; c.fillRect(0, 0, 1080, 1350);
  // Bandes Fiesta, dans l'angle
  c.save(); c.beginPath(); c.rect(620, 0, 460, 250); c.clip(); c.translate(1080, 0); c.rotate(-0.56);
  [C.teal, C.rose, C.orange].forEach((f, i) => { c.fillStyle = f; c.fillRect(-900, 128 + i * 24, 1400, 9); });
  c.restore();
  const d = card.d;
  let name = "";

  if (card.type === "sim") {
    name = `simulation-${card.code}`;
    text(card.title.toUpperCase(), M, 158, 84, { w: 700, max: 820 });
    text(`${card.when} · Wembanyama à ${card.minutes} min${card.foul ? ", gêné par les fautes" : ""}`, M, 212, 30, { ...small, max: 780 });
    const w = text(fr(card.total, 1), M, 480, 250, { w: 700, c: C.teal }), x = M + w + 34;
    text("CONTRES PROJETÉS", x, 420, 56, { w: 600, max: R - x });
    text(`${fr(card.three * 100)} % de chances d’en réussir 3 ou plus`, x, 470, 30, { ...small, max: R - x });
    text("LES PLUS EXPOSÉS", M, 590, 42, { w: 500 });
    card.top.forEach((p, i) => { const y = 660 + i * 106; text(p.name, M, y, 34, { f: SANS, max: 740 }); text(`${fr(p.pct)} %`, R, y + 2, 42, { f: MONO, w: 500, right: true }); bar(M, y + 22, W, 14, C.line); bar(M, y + 22, (W * p.pct) / 100, 14, p.pct >= 60 ? C.rose : i ? C.sil : C.teal); });
    text("Probabilité de subir au moins un contre. Estimation statistique.", M, 1206, 26, small);
  } else if (card.type === "duel") {
    const u = card.duel; name = `duel-${key(u.nom)}`;
    text("WEMBANYAMA", M, 170, 108, { w: 700, c: C.teal, max: 640 });
    text(`CONTRE ${u.nom.toUpperCase()}`, M, 278, 84, { w: 700 });
    text(`${pl(u.games, "match")} de saison régulière · ${pl(u.wins, "victoire")} des Spurs`, M, 332, 31, small);
    text(String(u.given), M, 640, 270, { w: 700, c: C.teal }); text(String(u.taken), R, 640, 270, { w: 700, c: C.orange, right: true });
    const t = u.given + u.taken || 1;
    if (u.given) bar(M, 690, (W * u.given) / t - (u.taken ? 3 : 0), 28, C.teal);
    if (u.taken) bar(M + (W * u.given) / t + 3, 690, (W * u.taken) / t - 3, 28, C.orange);
    text(`contres de Wemby sur ${surname(u.nom)}`, M, 768, 29, { ...small, max: 460 }); text(`contres de ${surname(u.nom)} sur Wemby`, R, 768, 29, { ...small, right: true, max: 460 });
    text("Par match", M, 880, 31, small); text("Wemby", 760, 880, 31, { ...small, right: true }); text(surname(u.nom), R, 880, 31, { ...small, right: true, max: 210 });
    ["Points", "Rebonds", "Contres"].forEach((l, i) => { const y = 958 + i * 86; c.fillStyle = C.line; c.fillRect(M, y - 58, W, 2); text(l, M, y, 36, { f: SANS }); text(fr(u.avg[i][0], 1), 760, y + 2, 44, { f: MONO, w: 500, right: true }); text(fr(u.avg[i][1], 1), R, y + 2, 44, { f: MONO, w: 500, right: true }); });
    text(`Matchs et moyennes : 2023-24 à ${sn(card.until)}. Contres de Wemby : au ${day(d.meta.victimesAu)}.`, M, 1212, 26, small);
  } else {
    const v = d.victims[card.id], r = victimRows(d)[card.id]; name = `contres-${key(v.nom)}`;
    text(v.nom.toUpperCase(), M, 170, 104, { w: 700, max: 760 });
    text(`${POS[v.poste]} · ${d.teams[v.equipe] ?? v.equipe}`, M, 224, 31, small);
    const w = text(String(v.total), M, 480, 260, { w: 700, c: C.teal }), x = M + w + 34;
    text(v.total > 1 ? "CONTRES SUBIS" : "CONTRE SUBI", x, 422, 64, { w: 600, max: R - x }); text("face à Victor Wembanyama", x, 470, 31, { ...small, max: R - x });
    const most = Math.max(...d.seasons.map((s) => r.bySeason[s.annee] ?? 0)), step = W / d.seasons.length;
    d.seasons.forEach((s, i) => { const n = r.bySeason[s.annee] ?? 0, a = M + i * step, l = step - 26; text(sn(s.annee), a, 562, 27, { ...small, f: MONO }); text(String(n), a, 624, 54, { w: 600 }); bar(a, 644, l, 12, C.line); bar(a, 644, (l * n) / most, 12, C.teal); });
    const B = clipsOf(d, v.id).filter((i) => d.blocks[i][3] != null);
    if (B.length) {
      c.save(); c.translate(540, 790); c.scale(1.62, 1.62); c.beginPath(); c.rect(-262, -54, 524, 300); c.clip();
      c.strokeStyle = "#4A5666"; c.lineWidth = 1.6; c.stroke(new Path2D(COURT));
      c.beginPath(); c.arc(0, 0, 7.5, 0, 7); c.strokeStyle = C.orange; c.lineWidth = 2.4; c.stroke();
      B.forEach((i) => { c.beginPath(); c.arc(d.blocks[i][3]!, d.blocks[i][4]!, 7, 0, 7); c.fillStyle = tone(d, i); c.fill(); c.lineWidth = 1.5; c.strokeStyle = C.bg; c.stroke(); });
      c.restore(); text(`Départ des tirs contrés, ${span(d)}`, M, 1230, 26, small);
    }
  }
  c.fillStyle = C.line; c.fillRect(M, 1258, W, 2);
  text("WEMBY // NO-FLY ZONE", M, 1308, 34, { w: 600, max: 480 });
  text(`${site.domain} · au ${day(d.meta.statsAu)}`, R, 1306, 26, { ...small, w: 600, c: C.teal, right: true, max: 440 });
  const blob = await new Promise<Blob>((ok, ko) => cv.toBlob((b) => (b ? ok(b) : ko(new Error("image vide"))), "image/png"));
  return { name: `${name}.png`, blob };
}
