import { SeasonTab } from "@/components/site/SeasonTab";
import { pageMetadata } from "@/lib/pageMetadata";

export const generateMetadata = pageMetadata("stats");
export default function Page() {
  return <SeasonTab />;
}
