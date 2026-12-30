import { RadarFacts, RadarReview } from "@/components/site/Facts";
import { Live } from "@/components/site/Live";
import { RadarTab } from "@/components/site/RadarTab";
import { radarFacts, reviewFacts } from "@/lib/facts";
import type { Archive } from "@/lib/forecast";
import { pageMetadata } from "@/lib/pageMetadata";
import type { WembyData } from "@/lib/types";
import kept from "@/public/data/radar_forecasts.json";
import raw from "@/public/data/wemby_data.json";

export const generateMetadata = pageMetadata("radar");
/** Le prochain match change dans la journée : la page est refaite toutes les heures. */
export const revalidate = 3600;
export default function Page() {
  const d = raw as unknown as WembyData, f = radarFacts(d), last = reviewFacts(d, kept as unknown as Archive);
  return <><Live page="radar"><RadarTab /></Live>{f && <RadarFacts f={f} />}{last && <RadarReview f={last} />}</>;
}
