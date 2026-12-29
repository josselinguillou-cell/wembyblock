import { RadarTab } from "@/components/site/RadarTab";
import { pageMetadata } from "@/lib/pageMetadata";

export const generateMetadata = pageMetadata("radar");
export default function Page() {
  return <RadarTab />;
}
