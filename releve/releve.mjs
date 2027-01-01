// Relevé ponctuel : chaînes anglophones d'Europe, et pays où chaque vidéo du site est lisible. Lecture seule.
import { readFileSync, writeFileSync } from "node:fs";
import { aboutSpurs } from "../scripts/lib/videoSearch.mjs";
const key = process.env.YOUTUBE_API_KEY, FROM = "2023-10-20", out = { chaines: {}, site: {} };
const call = async (path, params) => {
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams(params)}`, { headers: { "X-Goog-Api-Key": key } }), x = await r.json();
  if (!r.ok) throw new Error(`${path} ${r.status} ${x.error?.errors?.[0]?.reason}`);
  return x;
};
const etat = async (ids) => { const res = {}; for (let i = 0; i < ids.length; i += 50) for (const v of (await call("videos", { part: "snippet,contentDetails,status", id: ids.slice(i, i + 50).join(",") })).items) res[v.id] = { title: v.snippet.title, channel: v.snippet.channelTitle, published: v.snippet.publishedAt, duration: v.contentDetails.duration, restriction: v.contentDetails.regionRestriction, embeddable: v.status.embeddable, privacy: v.status.privacyStatus }; return res; };
const site = JSON.parse(readFileSync("public/data/video_overrides.json")), ids = new Set();
for (const g of Object.values(site)) if (g.sources) for (const s of [g.sources, ...g.blocks.map((b) => b.customSources ?? {})]) for (const v of Object.values(s)) if (v && !v.startsWith("BV")) ids.add(v);
out.site = await etat([...ids]);
for (const handle of ["NBAEurope", "NBAUK", "primevideosportuk", "SkySportsNBA", "NBAAfrica", "NBAAustralia", "NBACanada", "NBAIndia"]) {
  const c = { list: [] }; out.chaines[handle] = c;
  try {
    const ch = (await call("channels", { part: "snippet,statistics,contentDetails", forHandle: handle })).items?.[0];
    if (!ch) { c.error = "introuvable"; continue; }
    Object.assign(c, { id: ch.id, title: ch.snippet.title, country: ch.snippet.country, desc: ch.snippet.description.slice(0, 200), subs: ch.statistics.subscriberCount, pages: 0, total: 0 });
    let pageToken = "";
    while (c.pages < 250) {
      const x = await call("playlistItems", { part: "snippet,contentDetails", playlistId: ch.contentDetails.relatedPlaylists.uploads, maxResults: "50", ...(pageToken && { pageToken }) });
      c.pages++; c.total += x.items.length;
      for (const { snippet: s, contentDetails: d } of x.items) { const p = d.videoPublishedAt ?? s.publishedAt; c.oldest = p; if (p >= FROM && aboutSpurs(`${s.title} ${s.description}`)) c.list.push({ id: d.videoId, title: s.title, description: s.description, published: p }); }
      pageToken = x.nextPageToken;
      if (!pageToken || x.items.every((i) => (i.contentDetails.videoPublishedAt ?? i.snippet.publishedAt) < FROM)) break;
    }
    const e = await etat(c.list.map((v) => v.id)); c.list = c.list.map((v) => ({ ...e[v.id], ...v }));
  } catch (e) { c.error = e.message; }
  console.log(handle, c.title, c.country, c.subs, c.pages, c.total, c.oldest, c.list.length, c.error);
}
writeFileSync("releve/resultat.json", JSON.stringify(out));
