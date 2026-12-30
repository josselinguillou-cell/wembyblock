const e = process.env, f = (s) => e[Object.keys(e).find((k) => k.endsWith(s))];
const r = await fetch(f("REST_API_URL"), { method: "POST", headers: { Authorization: "Bearer " + f("REST_API_TOKEN") }, body: JSON.stringify(["ZCARD", "essai:cl:z:global"]) });
process.exit((await r.json()).result > 0 ? 0 : 1); // au moins un joueur ?
