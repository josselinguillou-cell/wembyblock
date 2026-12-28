import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { Lang } from "@/lib/i18n";
import { langParams, serverI18n } from "@/lib/messages";
import { site } from "@/lib/site";
import data from "@/public/data/wemby_data.json";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = langParams;
const size = { width: 1200, height: 630 };

const font = (file: string) => readFile(join(process.cwd(), "assets/fonts", file));

/** Image de partage de chaque langue */
export async function GET(_: Request, { params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Lang, { tr } = serverI18n(lang);
  const games = data.games as [string, string, number, number][];
  const total = games.reduce((a, g) => a + g[2], 0);
  // Oswald n'a pas de caractères chinois ou japonais : un extrait de Noto Sans CJK, limité à ces textes, les fournit.
  const [bold, regular, cjk] = await Promise.all([font("oswald-700.ttf"), font("oswald-400.ttf"), lang === "zh" || lang === "ja" ? font(`og-${lang}.otf`) : null]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#07090C", color: "#F8FAFC", padding: "52px 64px", fontFamily: "Oswald, Noto Sans CJK", position: "relative" }}>
        {["#00B2A9", "#EF426F", "#FF8200"].map((c, i) => (
          <div key={c} style={{ position: "absolute", left: 900, top: 120 + i * 34, width: 520, height: 11, background: c, transform: "rotate(-32deg)" }} />
        ))}
        <div style={{ display: "flex", fontSize: 84, fontWeight: 700, lineHeight: 1 }}>WEMBY <span style={{ color: "#00B2A9", margin: "0 20px" }}>{"//"}</span> NO-FLY ZONE</div>
        <div style={{ display: "flex", alignItems: "flex-end" }}>
          <div style={{ display: "flex", fontSize: 330, fontWeight: 700, lineHeight: 0.95 }}>{total}</div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 40, fontWeight: 400, marginLeft: 32, marginBottom: 34 }}><span>{tr("meta.ogBlocks")}</span><span style={{ color: "#98A4B3" }}>{tr("meta.ogGames", { n: games.length })}</span></div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 32, fontWeight: 400 }}><span style={{ color: "#00B2A9" }}>{site.domain}</span><span style={{ color: "#98A4B3" }}>{tr("meta.ogFan")}</span></div>
      </div>
    ),
    { ...size, fonts: [{ name: "Oswald", data: bold, weight: 700 }, { name: "Oswald", data: regular, weight: 400 }, ...(cjk ? [{ name: "Noto Sans CJK", data: cjk, weight: 400 as const }] : [])] },
  );
}
