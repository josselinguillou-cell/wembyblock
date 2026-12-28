import type { NextRequest } from "next/server";
import { refuse, reply } from "@/lib/adminGuard";
import type { VideoOverrides } from "@/lib/videoSources";
import rawLocal from "@/public/data/video_overrides.json";
import raw from "@/public/data/wemby_data.json";
import { findVideos } from "@/scripts/lib/autoFind.mjs";

export const maxDuration = 60;
const teams: Record<string, string> = raw.teams, overrides = rawLocal as unknown as VideoOverrides;

/** Vidéos trouvées pour un match, sans rien enregistrer. opponent : code (NYK) ou nom complet (New York Knicks). */
export async function POST(request: NextRequest) {
  const no = refuse(request);
  if (no) return no;
  const { date, opponent } = (await request.json().catch(() => null)) ?? {};
  const code = Object.keys(teams).find((k) => k !== "SAS" && (k === opponent || teams[k] === opponent));
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || !code) return reply({ error: "Date ou adversaire invalide." }, 400);
  const blocks = overrides[`${date}-${code}`]?.blocks ?? [];
  return reply({ videos: await findVideos({ team: teams[code], date, blocks, key: process.env.YOUTUBE_API_KEY?.trim() }) });
}
