const e = process.env, f = (s) => e[Object.keys(e).find((k) => k.endsWith(s))];
const q = async (...c) => (await (await fetch(f("REST_API_URL"), { method: "POST", headers: { Authorization: "Bearer " + f("REST_API_TOKEN") }, body: JSON.stringify(c) })).json()).result;
const P = "essai:cl:", G = await q("ZRANGE", P + "z:global", 0, -1, "WITHSCORES"); let bon = G.length > 0, jeux = 0;
for (let i = 0; i < G.length; i += 2) {
  const h = await q("HGETALL", P + "notes:" + G[i]); let s = 0;
  for (let j = 0; j < h.length; j += 2) { s += +h[j + 1]; jeux = Math.max(jeux, h.length / 2); bon &&= Math.floor(+(await q("ZSCORE", P + "z:" + h[j], G[i]))) === +h[j + 1]; }
  bon &&= Math.floor(+G[i + 1]) === s;
}
process.exit(jeux > 1 ? 0 : 1);
