import { ReplayFacts } from "@/components/site/Facts";
import { Live } from "@/components/site/Live";
import { CourtTab } from "@/components/site/CourtTab";
import { replayFacts } from "@/lib/facts";
import { pageMetadata } from "@/lib/pageMetadata";
import type { WembyData } from "@/lib/types";
import raw from "@/public/data/wemby_data.json";

export const generateMetadata = pageMetadata("replay");
export default function Page() {
  return <><Live page="replay"><CourtTab /></Live><ReplayFacts f={replayFacts(raw as unknown as WembyData)} /></>;
}
