"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { fr, surname } from "@/lib/format";
import { race, type RaceSeries } from "@/lib/stats";
import { useDash } from "./context";

const STYLE: Record<string, [string, string]> = { "Victor Wembanyama": ["#00B2A9", ""], "Manute Bol": ["#FF8200", "12 4"], "Dikembe Mutombo": ["#EF426F", "2 4"], "Hakeem Olajuwon": ["#9A7BEB", "7 4"], "Rudy Gobert": ["#C4CED4", ""] };
const val = (l: RaceSeries, n: number) => (l.v[n] == null ? "–" : `${l.exact || l.points.some((p) => p[0] === n) ? "" : "≈ "}${fr(Math.round(l.v[n]))}`);

export function Race() {
  const { d } = useDash(), all = race(d), [off, setOff] = useState<string[]>([]), [w, setW] = useState(0), [at, setAt] = useState<number | null>(null), box = useRef<HTMLDivElement>(null);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(e.contentRect.width)); o.observe(box.current!); return () => o.disconnect(); }, []);
  const L = useMemo(() => all.filter((l) => !off.includes(l.nom)), [all, off]), me = all[0], n = Math.min(250, d.games.length), show = at ?? n;
  const H = 400, l = 42, r = w < 600 ? 74 : 100, top = 14, bottom = H - 32, mx = Math.ceil(Math.max(...L.map((x) => x.v.at(-1)!)) / 200) * 200;
  const X = (x: number) => l + ((w - l - r) * x) / 250, Y = (y: number) => bottom - ((bottom - top) * y) / mx;
  const ends = L.filter((x) => x !== me).map((x) => ({ x, y: Y(x.v.at(-1)!) })).sort((a, b) => a.y - b.y);
  ends.forEach((e, i) => { if (i && e.y - ends[i - 1].y < 17) e.y = ends[i - 1].y + 17; });
  const estimated = all.filter((x) => !x.exact).map((x) => surname(x.nom));
  return (
    <div className="grid gap-4 lg:grid-cols-[1.7fr_1fr]">
      <div className="card p-5">
        <p className="note">Contres cumulés en saison régulière, du 1er au 250e match de carrière.</p>
        <div className="my-3 flex flex-wrap gap-x-5" role="group" aria-label="Joueurs comparés">
          {all.slice(1).map((x) => (
            <label key={x.nom} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
              <input type="checkbox" className="size-4.5 accent-[#C4CED4]" checked={!off.includes(x.nom)} onChange={(e) => setOff(e.target.checked ? off.filter((o) => o !== x.nom) : [...off, x.nom])} />
              <svg width="24" height="8" aria-hidden="true"><path d="M0 4H24" stroke={STYLE[x.nom][0]} strokeWidth="3" strokeDasharray={STYLE[x.nom][1]} /></svg>{x.nom}
            </label>
          ))}
        </div>
        <div ref={box}>
          {w > 0 && (
            <svg width={w} height={H} className="block touch-pan-y" role="img" aria-label="Contres cumulés selon le nombre de matchs joués" onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); setAt(Math.max(1, Math.min(250, Math.round(((e.clientX - b.left - l) / (w - l - r)) * 250)))); }} onPointerLeave={() => setAt(null)}>
              <g className="num" fontSize="12" fill="#98A4B3">
                {Array.from({ length: mx / 200 + 1 }, (_, i) => i * 200).map((y) => <g key={y}><path d={`M${l} ${Y(y)}H${w - r}`} stroke="#222834" /><text x={l - 8} y={Y(y) + 4} textAnchor="end">{y}</text></g>)}
                {[0, 50, 100, 150, 200, 250].map((x) => <text key={x} x={X(x)} y={H - 10} textAnchor="middle">{x}</text>)}
              </g>
              {[...L].reverse().map((x) => <g key={x.nom}><path d={`M${x.v.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join("L")}`} fill="none" stroke={STYLE[x.nom][0]} strokeWidth={x === me ? 4 : 2} strokeDasharray={STYLE[x.nom][1]} strokeLinejoin="round" />{x.points.map((p) => <circle key={p[0]} cx={X(p[0])} cy={Y(p[1])} r="4" fill={STYLE[x.nom][0]} stroke="#12161D" strokeWidth="2" />)}</g>)}
              <path d={`M${X(show)} ${top}V${bottom}`} stroke="#98A4B3" strokeDasharray="3 4" />
              <circle cx={X(me.v.length - 1)} cy={Y(me.v.at(-1)!)} r="6" fill="#00B2A9" stroke="#fff" strokeWidth="2" />
              <g fontSize="13" fontWeight="600" fill="#F8FAFC" stroke="#12161D" strokeWidth="5" paintOrder="stroke" strokeLinejoin="round">
                <text x={X(me.v.length - 1) - 12} y={Y(me.v.at(-1)!) - 12} textAnchor="end">Wembanyama</text>
                {ends.map((e) => <text key={e.x.nom} x={w - r + 8} y={e.y + 4}>{surname(e.x.nom)}</text>)}
              </g>
            </svg>
          )}
        </div>
      </div>
      <div className="card p-5">
        <h3 className="text-2xl font-medium">Après <span className="num">{show}</span> matchs</h3>
        <table className="mt-4 w-full text-[15px]"><thead className="text-left text-[13px] text-mut"><tr><th className="pb-2 font-medium">Joueur</th><th className="pb-2 text-right font-medium">Contres</th><th className="pb-2 text-right font-medium">Par match</th></tr></thead>
          <tbody>{[...L].sort((a, b) => (b.v[show] ?? -1) - (a.v[show] ?? -1)).map((x) => <tr key={x.nom} className="border-t border-line"><td className={`py-2.5 ${x === me ? "font-semibold text-teal" : ""}`}>{x.nom}</td><td className="num text-right">{val(x, show)}</td><td className="num text-right">{x.v[show] == null ? "–" : fr(x.v[show] / show, 2)}</td></tr>)}</tbody></table>
        <p className="note mt-4">{estimated.length ? `${estimated.join(", ")} : seuls les totaux de fin de saison (points sur la courbe) sont connus. Entre deux points, la ligne droite et les valeurs « ≈ » sont des estimations.` : "Toutes les courbes sont établies match par match."}</p>
      </div>
    </div>
  );
}
