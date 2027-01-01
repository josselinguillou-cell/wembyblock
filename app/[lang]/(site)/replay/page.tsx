import { ReplayFacts } from "@/components/site/Facts";
import { ReplayPage } from "@/components/site/ReplayPage";
import { replayFacts } from "@/lib/facts";
import { pageMetadata } from "@/lib/pageMetadata";
import type { WembyData } from "@/lib/types";
import raw from "@/public/data/wemby_data.json";

export const generateMetadata = pageMetadata("replay");
export default function Page() {
  return <ReplayPage facts={<ReplayFacts f={replayFacts(raw as unknown as WembyData)} />} />;
}
