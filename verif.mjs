process.env.GOOGLE_CLIENT_ID ||= "i"; process.env.GOOGLE_CLIENT_SECRET ||= "s";
const c = await import("./lib/classement.ts"); // le vrai code du classement, scores d'essai effacés ensuite
if (!c.ouvert()) process.exit(1);
await c.choisit("verif", "Verif 1"); const r = await c.enregistre("videur", 181, `v${Date.now()}`, "verif"), l = await c.classement("videur", "verif"); await c.efface("verif");
process.exit(r?.note === 500 && l.moi?.note === 500 && (await c.classement("videur", "verif")).moi === null ? 0 : 1);
