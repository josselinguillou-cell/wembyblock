"use client";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { fr } from "@/lib/format";
import { site } from "@/lib/site";
import type { WembyData } from "@/lib/types";
import { EASE, useModal } from "./ui";

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-t border-line pt-5"><h3 className="mb-3 text-xl font-medium">{title}</h3><div className="space-y-3 text-[15px] leading-relaxed text-mut [&_strong]:font-semibold [&_strong]:text-ink">{children}</div></section>
);

export function About({ d, legal, onClose }: { d: WembyData | null; legal: string; onClose: () => void }) {
  const ref = useModal(), m = d?.model, auto = d?.meta.source === "balldontlie";
  return (
    <dialog ref={ref} aria-labelledby="apropos" className="fixed inset-0 m-0 grid h-dvh max-h-none w-screen max-w-none items-end overflow-hidden bg-transparent text-ink backdrop:bg-transparent sm:place-items-center" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <motion.div className="absolute inset-0 bg-black/70" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
      <motion.div className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-line bg-card sm:max-h-[85dvh] sm:max-w-2xl sm:rounded-2xl" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.25, ease: EASE }}>
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-7"><h2 id="apropos" className="text-2xl font-medium">À propos et méthodologie</h2><button className="btn w-11 shrink-0 px-0" aria-label="Fermer" onClick={onClose}><X size={19} aria-hidden="true" /></button></div>
        <div className="space-y-7 overflow-y-auto px-5 py-6 sm:px-7 [&>:first-child]:border-0 [&>:first-child]:pt-0" tabIndex={0} role="region" aria-label="Contenu">
          <Part title="À propos">
            <p>Ce site analyse une seule chose : les contres de Victor Wembanyama. Il montre qui les subit, où, à quel moment, et ce que l’historique laisse attendre du prochain match.</p>
            <p>Sa vocation est analytique. Les chiffres couvrent la saison régulière, et une estimation est toujours signalée comme telle.</p>
          </Part>
          <Part title="Méthodologie">
            <p><strong>Collecte des données.</strong> {auto ? "Un programme reconstruit chaque jour les statistiques de la saison, les effectifs, les blessures et le calendrier." : "Des programmes rassemblent les statistiques, les effectifs, les blessures et le calendrier."} Le détail de chaque contre (joueur, position, instant) vient des feuilles de match action par action de la NBA. Une mise à jour incohérente est rejetée et les données précédentes restent en ligne.</p>
            <p><strong>Simulateur.</strong> La loi de Poisson transforme un nombre de contres attendus en probabilité d’en subir au moins un. Ce nombre dépend de quatre facteurs :</p>
            <ul className="list-disc space-y-1.5 pl-5 marker:text-teal">
              <li><strong>Chevauchement des minutes :</strong> le temps que le joueur devrait passer sur le terrain en même temps que Wembanyama.</li>
              <li><strong>Tirs dans la raquette :</strong> ses tirs à moins de 3 m pèsent le plus{m && ` (${fr(m.tauxProche * 100, 1)} % contrés, contre ${fr(m.tauxLoin * 100, 1)} % plus loin)`}, avec une correction selon leurs duels passés.</li>
              <li><strong>Fatigue :</strong> {m ? `au-delà de ${m.fatigueSeuil} minutes, l’efficacité baisse de ${fr(m.fatigueParMinute * 100, 1)} % par minute` : "l’efficacité baisse quand son temps de jeu s’allonge"}. C’est une hypothèse, non testée.</li>
              <li><strong>Risque de fautes :</strong> {m ? `si l’option est cochée, les contres attendus sont multipliés par ${fr(m.fautes, 2)}` : "si l’option est cochée, les contres attendus diminuent"}. C’est aussi une hypothèse.</li>
            </ul>
            <p>{m && m.calibration !== 1 && `Un coefficient de ${fr(m.calibration, 2)} s’applique ensuite au total. `}Ces résultats sont des estimations, pas des conseils de pari.</p>
            <p><strong>Calage vidéo à -5 s.</strong> Quand l’instant du contre est repéré dans un résumé YouTube, la lecture démarre 5 secondes avant. Sinon, la vidéo démarre au début et la fiche le précise. Certaines vidéos peuvent être indisponibles dans votre pays.</p>
          </Part>
          <Part title="Mentions légales">
            <p><strong>{site.domain} est un site de fan non officiel.</strong> Il n’est ni affilié à Victor Wembanyama, aux San Antonio Spurs ou à la NBA, ni approuvé ou sponsorisé par eux.</p>
            <p>Les marques, noms, logos, images et vidéos cités ou affichés appartiennent à leurs propriétaires respectifs. Les vidéos restent hébergées par YouTube.</p>
            {legal && <p><a className="text-ink underline" href={legal}>Éditeur, hébergeur et données personnelles</a></p>}
          </Part>
        </div>
      </motion.div>
    </dialog>
  );
}
