import { StatsFacts } from "@/components/site/Facts";
import { Live } from "@/components/site/Live";
import { SeasonTab } from "@/components/site/SeasonTab";
import { statsFacts } from "@/lib/facts";
import { pageMetadata } from "@/lib/pageMetadata";
import type { WembyData } from "@/lib/types";
import raw from "@/public/data/wemby_data.json";

export const generateMetadata = pageMetadata("stats");
export default function Page() {
  return <><Live page="stats"><SeasonTab /></Live><StatsFacts f={statsFacts(raw as unknown as WembyData)} /></>;
}
