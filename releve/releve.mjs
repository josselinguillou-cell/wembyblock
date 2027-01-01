// Relevé ponctuel des vidéos des chaînes officielles parlant des Spurs. Lecture seule ; coût : 1 unité pour 50 vidéos.
import { writeFileSync } from "node:fs";
import { aboutSpurs, SEARCHES } from "../scripts/lib/videoSearch.mjs";
const key = process.env.YOUTUBE_API_KEY, FROM = "2023-10-20", out = {};
const call = async (path, params) => {
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams(params)}`, { headers: { "X-Goog-Api-Key": key } }), x = await r.json();
  if (!r.ok) throw new Error(`${path} ${r.status} ${x.error?.errors?.[0]?.reason}`);
  return x;
};
for (const region of ["fr", "es", "pt", "ja"]) {
  const id = SEARCHES[region].channel, list = []; let pageToken = "", pages = 0, total = 0, oldest = "", error = null;
  try {
    while (pages < 600) {
      const x = await call("playlistItems", { part: "snippet,contentDetails", playlistId: "UU" + id.slice(2), maxResults: "50", ...(pageToken && { pageToken }) });
      pages++; total += x.items.length;
      for (const { snippet: s, contentDetails: c } of x.items) {
        const d = c.videoPublishedAt ?? s.publishedAt; oldest = d;
        if (d >= FROM && aboutSpurs(`${s.title} ${s.description}`)) list.push({ id: c.videoId, title: s.title, description: s.description, published: d });
      }
      pageToken = x.nextPageToken;
      if (!pageToken || x.items.every((i) => (i.contentDetails.videoPublishedAt ?? i.snippet.publishedAt) < FROM)) break;
    }
    for (let i = 0; i < list.length; i += 50) {
      const by = Object.fromEntries(list.slice(i, i + 50).map((v) => [v.id, v]));
      const x = await call("videos", { part: "contentDetails,status", id: Object.keys(by).join(",") });
      for (const v of x.items) Object.assign(by[v.id], { duration: v.contentDetails.duration, restriction: v.contentDetails.regionRestriction, embeddable: v.status.embeddable, privacy: v.status.privacyStatus });
    }
  } catch (e) { error = e.message; }
  out[region] = { pages, total, oldest, error, list };
  console.log(region, { pages, total, oldest, error, spurs: list.length });
}
writeFileSync("releve/resultat.json", JSON.stringify(out));
