import { PlayersFacts } from "@/components/site/Facts";
import { Live } from "@/components/site/Live";
import { PlayersPage } from "@/components/site/PlayersTab";
import { playersFacts } from "@/lib/facts";
import { pageMetadata } from "@/lib/pageMetadata";
import type { WembyData } from "@/lib/types";
import raw from "@/public/data/wemby_data.json";

export const generateMetadata = pageMetadata("players");
export default function Page() {
  return <><Live page="players"><PlayersPage /></Live><PlayersFacts f={playersFacts(raw as unknown as WembyData)} /></>;
}
