import { GamesPage } from "@/components/site/GamesPage";
import { pageMetadata } from "@/lib/pageMetadata";

export const generateMetadata = pageMetadata("games");
export default function Page() {
  return <GamesPage />;
}
