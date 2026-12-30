/**
 * Informations du site. Les titres et descriptions de chaque langue sont dans messages/.
 * À compléter avant la mise en ligne : `npm run check:site` signale les oublis.
 */
export const site = {
  name: "WEMBY // NO-FLY ZONE",
  /** Signature affichée dans le pied de page, les mentions légales et les images partagées */
  domain: "wembyblock.com",
  /** Nom donné à Google et aux réseaux sociaux ; le nom affiché sur le site reste `name` */
  searchName: "Wemby // No-Fly Zone",
  /** Adresse publique. NEXT_PUBLIC_SITE_URL la remplace si besoin. */
  url: (process.env.NEXT_PUBLIC_SITE_URL || (process.env.NODE_ENV === "development" ? "http://localhost:3000" : "https://wembyblock.com")).replace(/\/$/, ""),

  /** Fiches des contres : lecteur YouTube et lien vers NBA.com (voir README.md, « Avant la mise en ligne ») */
  videos: {
    /** Lecteur YouTube dans le tiroir. 0 : simple lien vers YouTube. */
    iframe: process.env.NEXT_PUBLIC_YOUTUBE !== "0",
    /** Lien vers le play-by-play officiel. Masqué par défaut : NBA.com n'accepte ces liens qu'avec son accord. */
    nba: process.env.NEXT_PUBLIC_NBA_LINKS === "1",
  },
  /** Portraits : {id} est l'identifiant NBA (lib/nbaIds.json), {slug} le nom (chet-holmgren). NEXT_PUBLIC_PORTRAITS=0 : initiales. */
  portraits: process.env.NEXT_PUBLIC_PORTRAITS === "0" ? "" : process.env.NEXT_PUBLIC_PORTRAITS || "https://cdn.nba.com/headshots/nba/latest/260x190/{id}.png",

  /** Classement des mini-jeux : bouton et mentions légales (même réglage que lib/classement.ts, voir next.config.mjs) */
  ranking: process.env.NEXT_PUBLIC_RANKING === "1",

  /** Responsable des données du classement, affiché dans les mentions légales quand il est ouvert (aussi dans public/jeux/classement.html) */
  controller: { name: "J. Guillou", email: "contact@wembyblock.com" },

  /** Mentions légales */
  editor: {
    /** true si le site est tenu à titre personnel, non professionnel */
    nonProfessional: true,
    /** Nom ou dénomination. Obligatoire pour un éditeur professionnel. */
    name: "",
    address: "",
    phone: "",
    /** Adresse de contact affichée sur le site */
    email: "",
    /** SIREN ou RCS, pour un éditeur professionnel */
    registration: "",
    /** Directeur de la publication, pour un éditeur professionnel */
    publicationDirector: "",
  },
  host: {
    name: "Vercel Inc.",
    address: "440 N Barranca Ave #4133, Covina, CA 91723",
    phone: "+1 559 288 7060",
  },
};
