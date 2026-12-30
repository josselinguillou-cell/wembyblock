"use client";
import { type FormEvent, useState } from "react";

/** onDone : appelé après la connexion ; par défaut, la page se recharge et affiche l'éditeur. */
export function Login({ onDone = () => location.reload(), expired, titre = "Gestion des vidéos" }: { onDone?: () => void; expired?: boolean; titre?: string }) {
  const [password, setPassword] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/admin/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      if (r.ok) return onDone();
      setError((await r.json()).error);
    } catch {
      setError("Le serveur ne répond pas.");
    }
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className="card w-full max-w-sm p-6">
      <h1 className="font-disp text-2xl font-medium uppercase">{titre}</h1>
      {expired && <p className="note mt-2">Votre session a expiré. Votre saisie est conservée.</p>}
      <input type="text" name="username" autoComplete="username" value="admin" readOnly hidden />
      <label className="mt-5 block text-sm text-mut" htmlFor="mdp">Mot de passe</label>
      <input id="mdp" type="password" autoComplete="current-password" autoFocus required className="field mt-1.5" value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="erreur" />
      <p id="erreur" role="alert" className="mt-2 min-h-5 text-sm text-rose">{error}</p>
      <button className="btn btn-on mt-2 w-full" disabled={busy}>{busy ? "Connexion…" : "Se connecter"}</button>
    </form>
  );
}
