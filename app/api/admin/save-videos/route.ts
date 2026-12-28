import type { NextRequest } from "next/server";
import { refuse, reply } from "@/lib/adminGuard";
import type { AdminGame, Edit } from "@/lib/adminVideos";
import type { GameRow } from "@/lib/types";
import type { VideoOverrides } from "@/lib/videoSources";
import rawLocal from "@/public/data/video_overrides.json";
import raw from "@/public/data/wemby_data.json";
import { applyEdits, checkOverrides, stringifyOverrides, TESTED } from "@/scripts/lib/videoOverrides.mjs";

const PATH = "public/data/video_overrides.json", MAX_BODY = 1_000_000;
const teams: Record<string, string> = raw.teams, rows = raw.games as unknown as GameRow[], local = rawLocal as unknown as VideoOverrides;

/** Erreur dont le texte peut être montré */
class Shown extends Error { constructor(message: string, readonly status = 502) { super(message); } }

/** Dit laquelle des deux variables manque, sans jamais montrer leur valeur */
const absent = () => `${["GITHUB_TOKEN", "GITHUB_REPO"].filter((k) => !process.env[k]?.trim()).join(" et ")} : absent du serveur. Dans Vercel, vérifiez le nom exact et l'environnement Production, puis redéployez.`;

/** Accepte propriétaire/dépôt, une adresse GitHub ou le dépôt seul : le propriétaire vient alors de Vercel, sinon du compte du jeton. */
async function fullName(value: string, token: string) {
  const repo = value.replace(/^https:\/\/github\.com\//, "").replace(/\/$/, "").replace(/\.git$/, "");
  if (/^[\w.-]+\/[\w.-]+$/.test(repo)) return repo;
  if (!/^[\w.-]+$/.test(repo)) throw new Shown("GITHUB_REPO doit avoir la forme propriétaire/dépôt.", 503);
  const owner = process.env.VERCEL_GIT_REPO_OWNER || (await fetch("https://api.github.com/user", { cache: "no-store", signal: AbortSignal.timeout(15_000), headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "User-Agent": "admin-videos" } }).then((r) => (r.ok ? r.json() : null)))?.login;
  if (!owner) throw new Shown("Propriétaire du dépôt inconnu : écrivez GITHUB_REPO sous la forme propriétaire/dépôt.", 503);
  return `${owner}/${repo}`;
}

async function github() {
  const token = process.env.GITHUB_TOKEN?.trim(), value = process.env.GITHUB_REPO?.trim();
  if (!token || !value) return null;
  const repo = await fullName(value, token);
  const branch = process.env.GITHUB_BRANCH?.trim() || "main", url = `https://api.github.com/repos/${repo}/contents/${PATH}`;
  const call = async (init?: RequestInit) => {
    const r = await fetch(init ? url : `${url}?ref=${encodeURIComponent(branch)}`, { ...init, cache: "no-store", signal: AbortSignal.timeout(15_000), headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "admin-videos" } });
    if (r.ok || r.status === 409) return r;
    console.error("github", r.status, (await r.text()).slice(0, 300));
    throw new Shown(r.status === 401 ? "GitHub refuse GITHUB_TOKEN : il est faux ou expiré." : r.status === 404 ? `GitHub ne trouve pas ${repo} avec ce jeton : vérifiez GITHUB_REPO, et que ce dépôt est bien sélectionné dans le jeton.` : r.status === 403 ? `Le jeton n'a pas le droit d'écrire dans ${repo} : donnez-lui « Contents : Read and write ».` : `GitHub a répondu par une erreur ${r.status}.`);
  };
  return {
    async read(): Promise<{ sha: string; overrides: VideoOverrides }> {
      const { sha, content } = await (await call()).json();
      return { sha, overrides: JSON.parse(Buffer.from(content, "base64").toString("utf8")) };
    },
    /** null si le fichier a changé entre la lecture et l'écriture */
    async write(sha: string, overrides: VideoOverrides, message: string): Promise<string | null> {
      const r = await call({ method: "PUT", body: JSON.stringify({ message, sha, branch, content: Buffer.from(stringifyOverrides(overrides)).toString("base64") }) });
      return r.status === 409 ? null : (await r.json()).commit.html_url;
    },
  };
}

const guarded = (f: (request: NextRequest) => Promise<Response>) => async (request: NextRequest) => {
  const no = refuse(request);
  if (no) return no;
  try {
    return await f(request);
  } catch (e) {
    if (e instanceof Shown) return reply({ error: e.message }, e.status);
    console.error("save-videos", e);
    return reply({ error: "GitHub ne répond pas. Réessayez dans un instant." }, 502);
  }
};

/** Fichier à jour, lu sur GitHub ; sans jeton, celui du site */
export const GET = guarded(async () => {
  let overrides = local, warning = "";
  try {
    const hub = await github();
    if (hub) overrides = (await hub.read()).overrides;
    else warning = `${absent()} L'export reste possible.`;
  } catch (e) {
    warning = `${e instanceof Shown ? e.message : "GitHub ne répond pas."} L'export reste possible.`;
  }
  const count = new Map(rows.map((g) => [`${g[0]}-${g[1]}`, g[2]]));
  const games = Object.keys(overrides).filter((k) => k !== TESTED).sort().reverse().map((key): AdminGame => { const opponent = key.slice(11); return { key, date: key.slice(0, 10), team: teams[opponent] ?? opponent, blocks: count.get(key) ?? overrides[key].blocks.length }; });
  return reply({ overrides, games, canSave: !warning, warning });
});

/** Vrai commit sans effet sur les vidéos : seule la date du test change dans le fichier. */
async function testPublication() {
  const hub = await github();
  if (!hub) return reply({ error: absent() }, 503);
  for (let attempt = 0; attempt < 3; attempt++) {
    const { sha, overrides } = await hub.read(), commit = await hub.write(sha, { ...overrides, [TESTED]: new Date().toISOString() } as unknown as VideoOverrides, "Vidéos : test de publication");
    if (commit) return reply({ overrides, commit });
  }
  return reply({ error: "Le fichier vient de changer sur GitHub. Réessayez." }, 409);
}

/** Enregistre les matchs modifiés dans un commit. Les autres matchs gardent leur version la plus récente sur GitHub. */
export const POST = guarded(async (request) => {
  const text = await request.text();
  if (text.length > MAX_BODY) return reply({ error: "Envoi trop volumineux." }, 413);
  let body: { edits?: Record<string, Edit>; test?: boolean };
  try { body = JSON.parse(text) ?? {}; } catch { return reply({ error: "Envoi illisible." }, 400); }
  if (body.test === true) return testPublication();
  const { edits } = body;
  if (!edits || typeof edits !== "object" || Array.isArray(edits) || Object.values(edits).some((e) => !e || typeof e !== "object")) return reply({ error: "Envoi illisible." }, 400);
  const keys = Object.keys(edits), hub = await github();
  if (!keys.length) return reply({ error: "Rien à enregistrer." }, 400);
  if (!hub) return reply({ error: absent() }, 503);
  for (let attempt = 0; attempt < 3; attempt++) {
    const { sha, overrides } = await hub.read(), missing = keys.find((k) => !Object.hasOwn(overrides, k));
    if (missing) return reply({ error: `Match inconnu : ${missing.slice(0, 20)}.` }, 400);
    const next: VideoOverrides = applyEdits(overrides, edits);
    const touched = Object.fromEntries(keys.map((k) => [k, next[k]])), problems = checkOverrides(touched, { games: keys.map((k) => [k.slice(0, 10), k.slice(11)]) });
    if (problems.length) return reply({ error: problems.slice(0, 3).join("\n") }, 400);
    if (stringifyOverrides(next) === stringifyOverrides(overrides)) return reply({ overrides, commit: null });
    const commit = await hub.write(sha, next, `Vidéos : ${keys.length > 3 ? `${keys.length} matchs` : keys.join(", ")}`);
    if (commit) return reply({ overrides: next, commit });
  }
  return reply({ error: "Le fichier vient de changer sur GitHub. Réessayez." }, 409);
});
