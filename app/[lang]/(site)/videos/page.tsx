import { CourtTab } from "@/components/site/CourtTab";
import { pageMetadata } from "@/lib/pageMetadata";

export const generateMetadata = pageMetadata("videos");
export default function Page() {
  return <CourtTab />;
}
