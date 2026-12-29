import { Site } from "@/components/site/Site";
import { heroImage } from "@/lib/heroImage";
import { site } from "@/lib/site";
import { summarize } from "@/lib/stats";
import type { WembyData } from "@/lib/types";
import raw from "@/public/data/wemby_data.json";

/** Barre du match, menu et pied de page : ils restent en place d'une page à l'autre, avec les données déjà chargées. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  // Les grands chiffres sont dans le HTML dès le premier affichage ; le reste se charge ensuite.
  return <Site summary={summarize(raw as unknown as WembyData)} config={{ ...site.videos, hero: heroImage(), portraits: site.portraits, legal: "/legal" }}>{children}</Site>;
}
