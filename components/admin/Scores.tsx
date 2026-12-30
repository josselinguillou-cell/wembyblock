"use client";
import { useEffect, useState } from "react";
import type { Ligne } from "@/lib/classement";

const JEUX = [["global", "Général"], ["videur", "Videur"], ["caissier", "Caissier"], ["magasinier", "Magasinier"], ["depanneur", "Dépanneur"], ["livreur", "Livreur"], ["astronaute", "Astronaute"], ["menuisier", "Menuisier"]];

/** Page privée : retirer un joueur des classements, en deux temps pour éviter une suppression par erreur */
export function Scores() {
  const [jeu, setJeu] = useState("global"), [tour, setTour] = useState(0), [lignes, setLignes] = useState<Ligne[] | null>(null), [choisi, setChoisi] = useState(""), [message, setMessage] = useState("");
  useEffect(() => {
    let actif = true;
    fetch(`/api/admin/classement?jeu=${jeu}`).then(async (r) => {
      const c = await r.json();
      if (!actif) return;
      if (r.ok) setLignes(c.lignes);
      else setMessage(c.erreur ?? c.error);
    }).catch(() => actif && setMessage("Le serveur ne répond pas."));
    return () => { actif = false; };
  }, [jeu, tour]);
  const retire = async (pseudo: string, bloque: boolean) => {
    try {
      const r = await fetch("/api/admin/classement", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pseudo, bloque }) }), c = await r.json();
      setMessage(r.ok ? `« ${pseudo} » est retiré de tous les classements${bloque ? ", et ce pseudo est bloqué" : ""}.` : c.erreur ?? c.error);
    } catch {
      setMessage("Le serveur ne répond pas.");
    }
    setChoisi("");
    setTour((n) => n + 1);
  };
  return (
    <main className="wrap max-w-2xl py-6">
      <h1 className="font-disp text-2xl font-medium uppercase">Classement des jeux</h1>
      <p className="note mt-1">Retirer un joueur l’efface des huit classements.</p>
      <label className="mt-5 block text-sm text-mut" htmlFor="jeu">Classement</label>
      <select id="jeu" className="field mt-1.5" value={jeu} onChange={(e) => { setLignes(null); setMessage(""); setJeu(e.target.value); }}>{JEUX.map(([k, nom]) => <option key={k} value={k}>{nom}</option>)}</select>
      <p role="status" className="my-3 min-h-5 text-sm">{message}</p>
      <ol className="card divide-y divide-line">
        {lignes?.map((l) => (
          <li key={l.pseudo} className="flex min-h-14 flex-wrap items-center gap-3 px-4 py-2">
            <span className="num w-8 text-mut">{l.rang}</span><span className="min-w-0 flex-1 truncate">{l.pseudo}</span><span className="num">{l.note}</span>
            {choisi === l.pseudo
              ? <span className="flex w-full flex-wrap gap-2"><button className="btn" onClick={() => retire(l.pseudo, false)}>Retirer</button><button className="btn" onClick={() => retire(l.pseudo, true)}>Retirer et bloquer le pseudo</button><button className="btn" onClick={() => setChoisi("")}>Annuler</button></span>
              : <button className="btn" aria-label={`Retirer ${l.pseudo}`} onClick={() => setChoisi(l.pseudo)}>Retirer</button>}
          </li>
        ))}
        {lignes?.length === 0 && <li className="p-4 text-mut">Aucun joueur pour le moment.</li>}
      </ol>
    </main>
  );
}
