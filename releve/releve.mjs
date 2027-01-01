// Relevé ponctuel : état des résumés trouvés pour 13 matchs, et chaînes qui les publient. Lecture seule.
import { writeFileSync } from "node:fs";
const key = process.env.YOUTUBE_API_KEY, out = { videos: {}, chaines: {} };
const call = async (path, params) => {
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams(params)}`, { headers: { "X-Goog-Api-Key": key } }), x = await r.json();
  if (!r.ok) throw new Error(`${path} ${r.status} ${x.error?.errors?.[0]?.reason}`);
  return x;
};
const etat = async (ids) => { const res = {}; for (let i = 0; i < ids.length; i += 50) for (const v of (await call("videos", { part: "snippet,contentDetails,status", id: ids.slice(i, i + 50).join(",") })).items) res[v.id] = { title: v.snippet.title, channel: v.snippet.channelTitle, channelId: v.snippet.channelId, description: v.snippet.description.slice(0, 500), published: v.snippet.publishedAt, duration: v.contentDetails.duration, restriction: v.contentDetails.regionRestriction, embeddable: v.status.embeddable, privacy: v.status.privacyStatus }; return res; };
const IDS = ["BQPi0WDlDb8", "9q8Ktalpbj8", "BeUYzSNFKes", "MwE98ICWpzM"];
out.videos = await etat(IDS);
for (const cid of new Set(Object.values(out.videos).filter((v) => v.channel !== "Phoenix Suns" && v.channel !== "Portland Trail Blazers").map((v) => v.channelId))) {
  const c = { list: [], total: 0 }; out.chaines[cid] = c;
  try {
    const ch = (await call("channels", { part: "snippet,statistics,contentDetails", id: cid })).items[0];
    Object.assign(c, { title: ch.snippet.title, subs: ch.statistics.subscriberCount });
    let pageToken = "";
    for (let n = 0; n < 150; n++) {
      const x = await call("playlistItems", { part: "snippet,contentDetails", playlistId: ch.contentDetails.relatedPlaylists.uploads, maxResults: "50", ...(pageToken && { pageToken }) });
      c.total += x.items.length;
      for (const { snippet: s, contentDetails: d } of x.items) { const p = d.videoPublishedAt ?? s.publishedAt; c.oldest = p; if (p >= "2024-10-20" && p < "2025-02-10" && /spurs|san antonio/i.test(s.title)) c.list.push(d.videoId); }
      pageToken = x.nextPageToken;
      if (!pageToken || c.oldest < "2024-10-20") break;
    }
    c.list = await etat(c.list);
  } catch (e) { c.error = e.message; }
}
writeFileSync("releve/resultat.json", JSON.stringify(out));
