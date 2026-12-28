import { type Lang, TAG } from "@/lib/i18n";
import { langParams, MESSAGES } from "@/lib/messages";
import { site } from "@/lib/site";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = langParams;

export async function GET(_: Request, { params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Lang;
  return Response.json({
    name: site.name, short_name: "WembyBlock", description: MESSAGES[lang].meta.description, lang: TAG[lang], id: "/", start_url: `/${lang}`, scope: "/", display: "standalone",
    background_color: "#07090C", theme_color: "#07090C", icons: [192, 512].map((n) => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })),
  }, { headers: { "Content-Type": "application/manifest+json" } });
}
