import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Mentions légales",
  alternates: { canonical: "/mentions-legales" },
  robots: { index: false },
};

const Line = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt>{label}</dt>
    <dd>{value || "À compléter"}</dd>
  </div>
);

export default function MentionsLegales() {
  const { editor, host } = site;
  return (
    <main className="wrap doc">
      <p>
        <Link href="/">Retour au site</Link>
      </p>
      <h1>Mentions légales</h1>

      <p>Ces informations concernent le site {site.domain}, site de fan non officiel.</p>

      <h2>Éditeur</h2>
      {editor.nonProfessional && !editor.name ? (
        <p>
          Ce site est édité à titre non professionnel. Son éditeur a choisi de rester anonyme et a communiqué son
          identité à l’hébergeur, comme le permet l’article 1-1 de la loi du 21 juin 2004 pour la confiance dans
          l’économie numérique.
        </p>
      ) : (
        <dl className="kv">
          <Line label="Nom" value={editor.name} />
          <Line label="Adresse" value={editor.address} />
          <Line label="Téléphone" value={editor.phone} />
          {!editor.nonProfessional && <Line label="Immatriculation" value={editor.registration} />}
          {!editor.nonProfessional && <Line label="Directeur de la publication" value={editor.publicationDirector} />}
        </dl>
      )}
      {editor.email && (
        <dl className="kv">
          <Line label="Contact" value={editor.email} />
        </dl>
      )}

      <h2>Hébergeur</h2>
      <dl className="kv">
        <Line label="Nom" value={host.name} />
        <Line label="Adresse" value={host.address} />
        <Line label="Téléphone" value={host.phone} />
      </dl>

      <h2>Données personnelles</h2>
      <p>
        Le site ne demande aucune information, ne crée pas de compte et n’utilise ni cookie, ni mesure d’audience, ni
        publicité. Les joueurs que vous cochez « Forfait » sont enregistrés dans votre navigateur seulement ; effacer
        les données du site les supprime. L’hébergeur peut conserver des journaux techniques, dont l’adresse IP, pour
        faire fonctionner et protéger le service.
      </p>
      {site.videos.iframe && (
        <p>
          Ouvrir une vidéo YouTube la charge depuis Google, qui reçoit votre adresse IP et peut enregistrer des
          informations dans votre navigateur. Rien n’est chargé tant que vous n’ouvrez pas de vidéo.
        </p>
      )}

      <h2>Données sportives et marques</h2>
      <p>
        Les statistiques viennent de sources tierces citées en bas de la page d’accueil et sont fournies sans garantie.
        Les probabilités sont des estimations, pas des conseils de pari. Ce site est indépendant : il n’est ni affilié,
        ni approuvé par la NBA, les San Antonio Spurs, Victor Wembanyama ou BALLDONTLIE. Les noms cités appartiennent à
        leurs titulaires.
      </p>
    </main>
  );
}
