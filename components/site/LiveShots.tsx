"use client";
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

export interface Shot { x: number; y: number; three: boolean }
const EVERY_MS = 650, FLY = 0.75;
export const TEAL = "#00B2A9", ROSE = "#EF426F";

/**
 * Un tir contré : l'arc part vers le panier, se brise en éclats et s'arrête dans une onde de choc.
 * `pace` raccourcit toute l'animation (1 : normale, 0,35 : lecture rapide).
 */
export function Impact({ shot: s, pace = 1, color, shards = false }: { shot: Shot; pace?: number; color: string; shards?: boolean }) {
  const fly = FLY * pace, wave = 0.85 * pace;
  const far = Math.hypot(s.x, s.y) || 1, reach = Math.min(0.62, Math.max(0.3, 34 / far));
  const ex = s.x * (1 - reach), ey = s.y * (1 - reach), lift = 8 + far * 0.1, side = s.x < 0 ? -1 : 1;
  const arc = `M${s.x} ${s.y}Q${(s.x + ex) / 2 + (side * lift * Math.abs(s.y)) / far} ${(s.y + ey) / 2 - (lift * Math.abs(s.x)) / far} ${ex} ${ey}`;
  const aim = Math.atan2(-s.y, -s.x);
  return (
    <g stroke={color} strokeLinecap="round">
      {[[9, 0.28], [2.6, 1]].map(([w, o]) => <motion.path key={w} d={arc} strokeWidth={w} initial={{ pathLength: 0, opacity: o }} animate={{ pathLength: 1, opacity: [o, o, 0] }} transition={{ pathLength: { duration: fly, ease: "easeIn" }, opacity: { duration: fly + 0.7 * pace, times: [0, 0.55, 1] } }} />)}
      {shards && [-1.15, -0.55, 0.05, 0.6, 1.2].map((a, n) => {
        const cx = Math.cos(aim + a), cy = Math.sin(aim + a), go = 20 + (n % 2) * 9;
        return <motion.line key={a} strokeWidth="2.2" initial={{ x1: ex, y1: ey, x2: ex, y2: ey, opacity: 0 }} animate={{ x1: [ex, ex + cx * go], y1: [ey, ey + cy * go], x2: [ex + cx * 7, ex + cx * (go + 5)], y2: [ey + cy * 7, ey + cy * (go + 5)], opacity: [0, 1, 0] }} transition={{ delay: fly, duration: 0.55 * pace, ease: "easeOut" }} />;
      })}
      <motion.circle cx={ex} cy={ey} fill="#fff" stroke="none" initial={{ r: 0, opacity: 0 }} animate={{ r: [0, 9, 0], opacity: [0, 1, 0] }} transition={{ delay: fly, duration: 0.3 * pace }} />
      {[0, 0.14 * pace].map((d) => <motion.circle key={d} cx={ex} cy={ey} initial={{ r: 2, opacity: 0, strokeWidth: 5 }} animate={{ r: s.three ? 46 : 36, opacity: [0, 1, 0], strokeWidth: 0.5 }} transition={{ delay: fly + d, duration: wave, ease: "easeOut", opacity: { delay: fly + d, duration: wave, times: [0, 0.08, 1] } }} />)}
    </g>
  );
}

/** « Tout afficher » : des tirs rejoués au hasard par-dessus les points. */
export function LiveShots({ shots }: { shots: Shot[] }) {
  const still = useReducedMotion(), box = useRef<SVGGElement>(null), n = useRef(0), [live, setLive] = useState<(Shot & { id: number })[]>([]);
  useEffect(() => {
    if (still || !shots.length) return;
    let seen = false;
    const o = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    o.observe(box.current!.ownerSVGElement!);
    const id = setInterval(() => {
      if (!seen || document.hidden) return;
      // Un tir sur quatre est pris parmi les 3 points, sinon trop rares pour être vus.
      const threes = shots.filter((s) => s.three), pool = n.current % 4 === 3 && threes.length ? threes : shots;
      const s = pool[Math.floor(Math.random() * pool.length)];
      setLive((l) => [...l.slice(-3), { ...s, id: n.current++ }]);
    }, EVERY_MS);
    return () => { o.disconnect(); clearInterval(id); };
  }, [shots, still]);
  return (
    <g ref={box} pointerEvents="none" fill="none" aria-hidden="true">
      {/* Sarcelle éclairci : reste lisible par-dessus les points de la raquette. */}
      {!still && live.map((s) => <Impact key={s.id} shot={s} color={s.three ? ROSE : "#4DF0E6"} />)}
    </g>
  );
}
