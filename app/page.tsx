import Home from "@/components/Home";
import { site } from "@/lib/site";
import { summarize } from "@/lib/stats";
import type { WembyData } from "@/lib/types";
import raw from "@/public/data/wemby_data.json";

export default function Page() {
  // Les grands chiffres sont dans le HTML dès le premier affichage ; le reste se charge ensuite.
  return <Home summary={summarize(raw as unknown as WembyData)} config={{ ...site.videos, portraits: site.portraits, legal: "/mentions-legales" }} />;
}
