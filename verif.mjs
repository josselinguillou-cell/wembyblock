const { GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET: cle } = process.env;
if (!id || !cle) process.exit(1);
const retour = "https://wembyblock-git-essai-jeu-josse-wemby.vercel.app/api/classement/google/retour";
// un faux code : Google répond « invalid_grant » si l'identifiant et le secret sont bons
const j = await (await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ code: "essai", client_id: id, client_secret: cle, redirect_uri: retour, grant_type: "authorization_code" }) })).json();
const a = await fetch(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: id, redirect_uri: retour, response_type: "code", scope: "openid email", state: "x" })}`);
process.exit(j.error === "invalid_grant" && !a.url.includes("/oauth/error") ? 0 : 1);
