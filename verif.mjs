// Vérification temporaire : aucune valeur n'est affichée
const { KV_REST_API_URL: u, KV_REST_API_TOKEN: t } = process.env;
if (!u || !t) { console.error("Base absente"); process.exit(1); }
const k = "essai:verif", r = await fetch(`${u}/pipeline`, { method: "POST", headers: { Authorization: `Bearer ${t}` }, body: JSON.stringify([["ZADD", k, 5, "a"], ["ZREVRANK", k, "a"], ["DEL", k]]) });
const j = await r.json(); if (!r.ok || j[1]?.result !== 0) { console.error("Base injoignable", r.status); process.exit(1); }
console.log("Base OK");
