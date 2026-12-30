import { RadarFacts } from "@/components/site/Facts";
import { Live } from "@/components/site/Live";
import { RadarTab } from "@/components/site/RadarTab";
import { radarFacts } from "@/lib/facts";
import { pageMetadata } from "@/lib/pageMetadata";
import type { WembyData } from "@/lib/types";
import raw from "@/public/data/wemby_data.json";

export const generateMetadata = pageMetadata("radar");
/** Le prochain match change dans la journée : la page est refaite toutes les heures. */
export const revalidate = 3600;
export default function Page() {
  const f = radarFacts(raw as unknown as WembyData);
  return <><Live page="radar"><RadarTab /></Live>{f && <RadarFacts f={f} />}</>;
}
