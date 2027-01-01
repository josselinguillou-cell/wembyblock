// Relevé ponctuel, lecture seule : pays où chaque vidéo du site est lisible, et vidéos des Spurs sur d'autres chaînes NBA officielles.
import { readFileSync, writeFileSync } from "node:fs";
import { aboutSpurs } from "../scripts/lib/videoSearch.mjs";
const key = process.env.YOUTUBE_API_KEY, FROM = "2023-10-20", out = { videos: {}, channels: {} };
const call = async (path, params) => {
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams(params)}`, { headers: { "X-Goog-Api-Key": key } }), x = await r.json();
  if (!r.ok) throw new Error(`${path} ${r.status} ${x.error?.errors?.[0]?.reason}`);
  return x;
};
const details = async (ids) => {
  const got = {};
  for (let i = 0; i < ids.length; i += 50) for (const v of (await call("videos", { part: "snippet,contentDetails,status", id: ids.slice(i, i + 50).join(",") })).items) got[v.id] = { title: v.snippet.title, channel: v.snippet.channelTitle, published: v.snippet.publishedAt, duration: v.contentDetails.duration, restriction: v.contentDetails.regionRestriction ?? null, embeddable: v.status.embeddable };
  return got;
};
const used = new Set();
for (const g of Object.values(JSON.parse(readFileSync("releve/site.json", "utf8")))) for (const v of g) used.add(v);
out.videos = await details([...used]);
for (const handle of ["NBAEurope", "NBAUK", "NBAIndia", "NBAAfrica", "NBACanada", "NBAAustralia", "NBAPhilippines", "NBADeutschland", "NBAItalia", "NBAMiddleEast", "spurs"]) {
  const o = (out.channels[handle] = { list: [] });
  try {
    const c = (await call("channels", { part: "snippet,statistics", forHandle: handle })).items?.[0];
    if (!c) { o.error = "chaîne inconnue"; continue; }
    Object.assign(o, { id: c.id, name: c.snippet.title, subs: c.statistics.subscriberCount });
    const found = []; let pageToken = "", pages = 0;
    while (pages < 250) {
      const x = await call("playlistItems", { part: "snippet,contentDetails", playlistId: "UU" + c.id.slice(2), maxResults: "50", ...(pageToken && { pageToken }) });
      pages++;
      for (const { snippet: s, contentDetails: d } of x.items) if ((d.videoPublishedAt ?? "") >= FROM && aboutSpurs(s.title)) found.push(d.videoId);
      pageToken = x.nextPageToken;
      if (!pageToken || x.items.every((i) => (i.contentDetails.videoPublishedAt ?? i.snippet.publishedAt) < FROM)) break;
    }
    o.pages = pages; o.list = await details(found);
  } catch (e) { o.error = e.message; }
  console.log(handle, o.name, o.pages, Object.keys(o.list).length, o.error);
}
writeFileSync("releve/resultat.json", JSON.stringify(out));
