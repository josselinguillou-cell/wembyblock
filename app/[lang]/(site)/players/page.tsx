import { PlayersPage } from "@/components/site/PlayersTab";
import { pageMetadata } from "@/lib/pageMetadata";

export const generateMetadata = pageMetadata("players");
export default function Page() {
  return <PlayersPage />;
}
