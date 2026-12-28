import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/lib/site";
import data from "@/public/data/wemby_data.json";

export const alt = "WEMBY // NO-FLY ZONE : total de contres de Victor Wembanyama en carrière";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const font = (w: number) => readFile(join(process.cwd(), `assets/fonts/oswald-${w}.ttf`));

export default async function Image() {
  const games = data.games as [string, string, number, number][];
  const total = games.reduce((a, g) => a + g[2], 0);
  const [bold, regular] = await Promise.all([font(700), font(400)]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#090B0E", color: "#F8FAFC", padding: "52px 64px", fontFamily: "Oswald", position: "relative" }}>
        {["#00B2A9", "#EF426F", "#FF8200"].map((c, i) => (
          <div key={c} style={{ position: "absolute", left: 900, top: 120 + i * 34, width: 520, height: 11, background: c, transform: "rotate(-32deg)" }} />
        ))}
        <div style={{ display: "flex", fontSize: 84, fontWeight: 700, lineHeight: 1 }}>WEMBY <span style={{ color: "#00B2A9", margin: "0 20px" }}>{"//"}</span> NO-FLY ZONE</div>
        <div style={{ display: "flex", alignItems: "flex-end" }}>
          <div style={{ display: "flex", fontSize: 330, fontWeight: 700, lineHeight: 0.95 }}>{total}</div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 40, fontWeight: 400, marginLeft: 32, marginBottom: 34 }}><span>contres en carrière</span><span style={{ color: "#98A4B3" }}>{`${games.length} matchs de saison régulière`}</span></div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 32, fontWeight: 400 }}><span style={{ color: "#00B2A9" }}>{site.domain}</span><span style={{ color: "#98A4B3" }}>Site de fan non officiel</span></div>
      </div>
    ),
    { ...size, fonts: [{ name: "Oswald", data: bold, weight: 700 }, { name: "Oswald", data: regular, weight: 400 }] },
  );
}
