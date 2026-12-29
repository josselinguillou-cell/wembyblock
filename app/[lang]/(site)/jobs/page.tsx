import { JobsTab } from "@/components/site/JobsTab";
import { pageMetadata } from "@/lib/pageMetadata";

export const generateMetadata = pageMetadata("jobs");
export default function Page() {
  return <JobsTab />;
}
