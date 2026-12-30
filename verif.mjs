const e = process.env, trouve = (fin) => e[Object.keys(e).find((k) => k.endsWith(fin))];
const u = trouve("REST_API_URL") ?? trouve("REDIS_REST_URL"), t = trouve("REST_API_TOKEN") ?? trouve("REDIS_REST_TOKEN");
if (!u || !t) process.exit(1);
const r = await fetch(`${u}/pipeline`, { method: "POST", headers: { Authorization: `Bearer ${t}` }, body: JSON.stringify([["ZADD", "essai:verif", 5, "a"], ["ZREVRANK", "essai:verif", "a"], ["DEL", "essai:verif"]]) });
process.exit(r.ok && (await r.json())[1]?.result === 0 ? 0 : 1);
