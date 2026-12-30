/* Classement des mini-jeux. Chaque jeu annonce « jeu:debut » et « jeu:fin » ; tout le reste se passe ici.
   Le joueur se connecte et choisit un pseudo une fois ; ensuite chaque partie part toute seule, et seul un record change le classement. */
(() => {
  "use strict";
  const jeu = document.currentScript.dataset.jeu, $ = (i) => document.getElementById(i);
  const NOMS = { videur: "du Videur", caissier: "du Caissier", magasinier: "du Magasinier", depanneur: "du Dépanneur", livreur: "du Livreur", astronaute: "de l’Astronaute", menuisier: "du Menuisier" };
  const lis = () => { try { return JSON.parse(localStorage.wembyAttente ?? "{}"); } catch { return {}; } };
  const ecris = (v) => { try { localStorage.wembyAttente = JSON.stringify(v); } catch {} };
  const nb = (n) => n.toLocaleString("fr-FR"), rang = (n) => (n === 1 ? "1er" : `${nb(n)}e`);
  const el = (b, c, t, a) => { const e = document.createElement(b); if (c) e.className = c; if (t) e.textContent = t; return Object.assign(e, a); };
  const appel = async (chemin, corps, methode = corps ? "POST" : "GET") => {
    try {
      const r = await fetch(`/api/classement${chemin}`, { method: methode, ...(corps ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) } : {}) });
      return { statut: r.status, ...(await r.json()) };
    } catch { return { statut: 0, erreur: "Pas de connexion." }; }
  };

  document.head.append(el("style", "", `.cl{display:grid;gap:8px;border:2.5px solid var(--n);border-radius:12px;padding:12px;font-size:15px;line-height:1.4}.cl[hidden]{display:none}.cl p{margin:0}.cl form{display:grid;gap:8px}.cl label{font-weight:600}
.cl input:not([type=checkbox]){font:600 17px Inter,sans-serif;color:var(--n);width:100%;min-width:0;min-height:48px;padding:8px 12px;border:2.5px solid var(--n);border-radius:10px;background:#fff;-webkit-user-select:text;user-select:text;touch-action:manipulation}
.cl .age{display:flex;gap:10px;align-items:center;min-height:44px;font-weight:500}.cl .age input{width:24px;height:24px;margin:0;flex:none;accent-color:var(--n)}
.cl :is(input,a,button):focus-visible{outline:3px solid var(--n);outline-offset:2px}.cl .non{color:#b3173b;font-weight:600}.cl .non:empty{display:none}.cl .rg{font:700 21px/1.25 Oswald,sans-serif}
.cl .txt{color:var(--n);font:600 15px/1.3 Inter,sans-serif;text-decoration:underline;padding:0;min-height:44px;display:inline-flex;align-items:center;border:0;background:none;justify-self:start;cursor:pointer}
.act button{padding-inline:8px}.jeux{display:grid;grid-template-columns:1fr 1fr;gap:10px}.jeux a{font:700 19px/1.15 Oswald,sans-serif;color:var(--n);text-decoration:none;border:2.5px solid var(--n);border-radius:12px;min-height:64px;padding:8px 12px;display:flex;flex-direction:column;justify-content:center;touch-action:manipulation}.jeux a:first-child{grid-column:1/-1}.jeux small{font:600 13px Inter,sans-serif}.jeux [aria-current]{background:#fff!important;border-style:dashed}.jeux a:focus-visible{outline:3px solid var(--n);outline-offset:3px}.ecran h2{font:700 26px/1.1 Oswald,sans-serif}
.cl .goo{display:flex;align-items:center;justify-content:center;gap:12px;min-height:48px;padding:8px 14px;border:1.5px solid #747775;border-radius:10px;background:#fff;color:#1f1f1f;font:600 16px/1.2 Inter,sans-serif;text-decoration:none}.cl .goo svg{width:20px;height:20px;flex:none}`));

  const G = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  const google = () => { const a = el("a", "goo"); a.href = `/api/classement/google?retour=${encodeURIComponent(location.pathname + (jeu ? "" : location.hash))}`; a.innerHTML = `${G}<span>Se connecter avec Google</span>`; return a; };
  const tableau = () => el("a", "txt", "Voir le classement", { href: `/jeux/classement.html${jeu ? `#${jeu}` : ""}` });

  let etat = { ouvert: false, connecte: false, pseudo: null };
  /* choix du pseudo, juste après la première connexion ou pour en changer */
  let serie = 0;
  function pseudo(titre, apres, actuel) {
    const n = `cl${++serie}`, f = el("form"), p = el("input", "", "", { id: n, maxLength: 24, placeholder: "3 à 12 caractères", autocomplete: "nickname", spellcheck: false, required: true, value: actuel ?? "" }), dit = el("p", "non", "", { id: `${n}e` });
    const age = el("label", "age"), case_ = el("input", "", "", { type: "checkbox", required: true, checked: !!actuel }), ok = el("button", "p", actuel ? "Changer" : "Valider");
    p.setAttribute("autocapitalize", "off"); p.setAttribute("aria-describedby", dit.id); dit.setAttribute("role", "alert"); age.append(case_, "J’ai 15 ans ou plus."); if (actuel) age.style.display = "none";
    p.addEventListener("keydown", (e) => e.stopPropagation());
    f.onsubmit = async (e) => {
      e.preventDefault(); if (ok.disabled) return; ok.disabled = true; dit.textContent = "";
      const r = await appel("/compte", { pseudo: p.value, age: case_.checked }); ok.disabled = false;
      if (r.statut === 200) { etat.pseudo = r.pseudo; return apres(); }
      dit.textContent = r.erreur; p.setAttribute("aria-invalid", "true"); p.focus();
    };
    f.append(el("label", "", titre, { htmlFor: n }), p, age, dit, ok); if (!actuel) f.append(el("a", "txt", "Vos données personnelles", { href: "/jeux/classement.html#donnees" })); return f;
  }

  const suite = new URLSearchParams(location.search).get("connexion");
  if (suite) history.replaceState(null, "", location.pathname + location.hash);
  const souci = { annulee: "La connexion n’a pas abouti.", echec: "Google n’a pas répondu. Réessayez dans un instant.", refusee: "Ce compte n’a plus accès au classement." }[suite];

  window.Classement = { appel, el, nb, rang, google, pseudo, souci, etat: () => etat };
  if (!jeu) return;

  /* ---- Changer de jeu : marche aussi quand le classement est fermé ---- */
  const JEUX = [["videur", "Le Videur", "#ef5b7b"], ["caissier", "Le Caissier", "#f6b73c"], ["magasinier", "Le Magasinier", "#5fc3e4"], ["depanneur", "Le Dépanneur", "#8fd6a8"], ["livreur", "Le Livreur", "#ffa15c"], ["astronaute", "L’Astronaute", "#a3b1f5"], ["menuisier", "Le Menuisier", "#e7c08a"]];
  const choix = el("div", "ecran"), carte = el("div", "carte"), liste = el("nav", "jeux"), retour = el("button", "", "Fermer", { type: "button" });
  choix.hidden = true; carte.setAttribute("role", "dialog"); carte.setAttribute("aria-modal", "true"); carte.setAttribute("aria-label", "Changer de jeu"); liste.setAttribute("aria-label", "Jeux");
  for (const [id, nom, fond] of JEUX) { const a = el("a", "", nom, { href: `${id}.html` }); a.style.background = fond; if (id === jeu) { a.setAttribute("aria-current", "page"); a.append(el("small", "", "ce jeu")); } liste.append(a); }
  const tete = el("h2", "", "Changer de jeu"); carte.append(tete, liste, el("a", "lien", "Retour au site", { href: `/jobs#${jeu}` }), retour); /* sans langue : le site choisit celle du visiteur */ choix.append(carte); document.body.append(choix);
  let dela = null;
  const ferme = () => { choix.hidden = true; dela?.focus(); };
  const ouvre = (e) => { dela = e.currentTarget; choix.hidden = false; choix.scrollTop = 0; liste.querySelector("a:not([aria-current])").focus({ preventScroll: true }); };
  retour.onclick = ferme; choix.onclick = (e) => { if (e.target === choix) ferme(); };
  liste.querySelector("[aria-current]").onclick = (e) => { e.preventDefault(); ferme(); };
  choix.addEventListener("keydown", (e) => {
    if (e.key === "Escape") return ferme();
    if (e.key !== "Tab") return;
    const f = [...choix.querySelectorAll("a,button")], bout = e.shiftKey ? f[0] : f.at(-1); if (document.activeElement === bout) { e.preventDefault(); (e.shiftKey ? f.at(-1) : f[0]).focus(); }
  });
  const bouton = () => el("button", "", "Changer de jeu", { type: "button", onclick: ouvre });
  $("re").after(bouton()); $("copie").style.gridColumn = "1/-1"; $("go").after(bouton());

  /* ---- Dans un jeu : l'écran d'accueil et la fiche de paie ---- */
  let partie = null, numero = 0;
  const accueil = el("div", "cl"), fiche = el("div", "cl"); accueil.hidden = fiche.hidden = true; fiche.setAttribute("role", "status");
  $("go").before(accueil); document.querySelector("#fin .act").before(fiche);

  const resultat = (r) => !r.rang ? [el("p", "rg", "0 sur\u00a01\u00a0000"), el("p", "", "Pour entrer au classement, il faut au moins finir la journée sans dette.")] : [
    el("p", "rg", r.record ? `Record enregistré : ${nb(r.note)} sur\u00a01\u00a0000` : `${nb(r.note)} sur\u00a01\u00a0000. Votre record reste ${nb(r.meilleure)}.`),
    el("p", "", `${etat.pseudo}, vous êtes ${rang(r.rang)} sur ${nb(r.total)} au classement ${NOMS[jeu]} et ${rang(r.rangGlobal)} sur ${nb(r.totalGlobal)} au général.`)];

  async function lisEtat() {
    const r = await appel(`?jeu=${jeu}`);
    etat = { ouvert: r.statut === 200, connecte: !!r.connecte, pseudo: r.pseudo ?? null, moi: r.moi, total: r.total };
  }
  function montreAccueil(plus) {
    accueil.hidden = !etat.ouvert; if (!etat.ouvert) return;
    const tete = souci && !etat.connecte ? [el("p", "non", souci)] : [];
    if (!etat.connecte) accueil.replaceChildren(...tete, el("p", "", "Connectez-vous une fois : vos records entreront tout seuls au classement."), google(), tableau());
    else if (!etat.pseudo) accueil.replaceChildren(pseudo("Choisissez votre pseudo public", async () => { await lisEtat(); montreAccueil(await rattrape()); }));
    else accueil.replaceChildren(...(plus ? resultat(plus) : [el("p", "", etat.moi ? `${etat.pseudo}, votre record est de ${nb(etat.moi.note)} sur\u00a01\u00a0000. Vous êtes ${rang(etat.moi.rang)} sur ${nb(etat.total)}.` : `Vous jouez sous le pseudo ${etat.pseudo}.`)]), tableau());
  }

  /* une partie jouée avant la connexion, ou sans réseau, est gardée une heure et renvoyée toute seule */
  const garde = (p) => { const l = lis(); if (!l[p.jeu] || l[p.jeu].net <= p.net || Date.now() - l[p.jeu].le > 36e5) ecris({ ...l, [p.jeu]: { ...p, le: Date.now() } }); };
  async function rattrape() {
    const l = lis(); let ici = null; if (!etat.pseudo) return null;
    ecris({});
    for (const { le, ...p } of Object.values(l)) {
      if (Date.now() - le > 36e5) continue;
      const r = await appel("", p);
      if (r.statut === 0 || r.statut >= 500) garde(p); else if (r.statut === 200 && p.jeu === jeu) ici = r;
    }
    return ici;
  }

  async function finis({ net, jeton, n }) {
    fiche.hidden = false; fiche.replaceChildren(el("p", "", "Enregistrement du score…"));
    const j = await jeton, corps = { jeu, net, jeton: j }; if (n !== numero) { if (j && etat.pseudo) appel("", corps); return; }
    if (!j) return fiche.replaceChildren(el("p", "", "Cette partie n’a pas pu être enregistrée, faute de réseau au départ."));
    if (!etat.connecte) { garde(corps); return fiche.replaceChildren(el("p", "", "Connectez-vous pour entrer au classement. Cette partie sera enregistrée."), google()); }
    if (!etat.pseudo) return fiche.replaceChildren(pseudo("Choisissez votre pseudo public", () => { montreAccueil(); finis({ net, jeton, n }); }));
    const r = await appel("", corps); if (n !== numero) return;
    if (r.statut === 200) fiche.replaceChildren(...resultat(r), tableau());
    else if (r.statut === 401) { await lisEtat(); montreAccueil(); if (etat.ouvert && !etat.pseudo) finis({ net, jeton, n }); }
    else if (r.statut === 0 || r.statut >= 500) { garde(corps); fiche.replaceChildren(el("p", "", "Pas de réseau. Le score partira tout seul si vous rouvrez un jeu dans l’heure.")); }
    else fiche.replaceChildren(el("p", "", r.erreur));
  }

  addEventListener("jeu:debut", () => {
    numero++; fiche.hidden = true; document.activeElement?.blur?.();
    partie = etat.ouvert ? { n: numero, jeton: appel("/partie", { jeu }).then((r) => r.jeton) } : null;
  });
  addEventListener("jeu:fin", (e) => { if (partie) finis({ ...partie, net: e.detail }); partie = null; });

  lisEtat().then(async () => { montreAccueil(); if (etat.pseudo) { const r = await rattrape(); if (r) { await lisEtat(); montreAccueil(r); } } });
})();
