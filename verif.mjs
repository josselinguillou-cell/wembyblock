const id = process.env.GOOGLE_CLIENT_ID?.trim(); if (!id) process.exit(1);
for (const h of ["wembyblock-git-essai-jeu-josse-wemby.vercel.app", "wembyblock.com"]) {
  const a = await fetch(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: id, redirect_uri: `https://${h}/api/classement/google/retour`, response_type: "code", scope: "openid email", state: "x" })}`);
  if (a.url.includes("/oauth/error")) process.exit(1);
}
