const id = process.env.GOOGLE_CLIENT_ID?.trim(), cle = process.env.GOOGLE_CLIENT_SECRET?.trim();
if (!id || !cle) process.exit(1);
const j = await (await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ code: "essai", client_id: id, client_secret: cle, redirect_uri: "https://wembyblock-git-essai-jeu-josse-wemby.vercel.app/api/classement/google/retour", grant_type: "authorization_code" }) })).json();
process.exit(j.error === "invalid_grant" ? 0 : 1); // invalid_client si la clé ou le secret est faux
