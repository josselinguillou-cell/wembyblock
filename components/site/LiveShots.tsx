"use client";
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

export interface Shot { x: number; y: number; three: boolean }
const EVERY_MS = 650, FLY = 0.75;

/** Tirs réels rejoués au hasard : l'arc part vers le panier et s'arrête net dans une onde de choc. */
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
      {!still && live.map((s) => {
        const far = Math.hypot(s.x, s.y) || 1, reach = Math.min(0.62, Math.max(0.3, 34 / far)), color = s.three ? "#EF426F" : "#4DF0E6"; // sarcelle éclairci : reste lisible par-dessus les points de la raquette
        const ex = s.x * (1 - reach), ey = s.y * (1 - reach), lift = 8 + far * 0.1, side = s.x < 0 ? -1 : 1;
        const arc = `M${s.x} ${s.y}Q${(s.x + ex) / 2 + (side * lift * Math.abs(s.y)) / far} ${(s.y + ey) / 2 - (lift * Math.abs(s.x)) / far} ${ex} ${ey}`;
        return (
          <g key={s.id} stroke={color} strokeLinecap="round">
            {[[9, 0.28], [2.6, 1]].map(([w, o]) => <motion.path key={w} d={arc} strokeWidth={w} initial={{ pathLength: 0, opacity: o }} animate={{ pathLength: 1, opacity: [o, o, 0] }} transition={{ pathLength: { duration: FLY, ease: "easeIn" }, opacity: { duration: FLY + 0.7, times: [0, 0.55, 1] } }} />)}
            <motion.circle cx={ex} cy={ey} fill="#fff" stroke="none" initial={{ r: 0, opacity: 0 }} animate={{ r: [0, 9, 0], opacity: [0, 1, 0] }} transition={{ delay: FLY, duration: 0.3 }} />
            {[0, 0.14].map((d) => <motion.circle key={d} cx={ex} cy={ey} initial={{ r: 2, opacity: 0, strokeWidth: 5 }} animate={{ r: s.three ? 46 : 36, opacity: [0, 1, 0], strokeWidth: 0.5 }} transition={{ delay: FLY + d, duration: 0.85, ease: "easeOut", opacity: { delay: FLY + d, duration: 0.85, times: [0, 0.08, 1] } }} />)}
          </g>
        );
      })}
    </g>
  );
}
