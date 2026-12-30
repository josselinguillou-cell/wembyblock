import { JobsFacts } from "@/components/site/Facts";
import { JobsTab } from "@/components/site/JobsTab";
import { Live } from "@/components/site/Live";
import { pageMetadata } from "@/lib/pageMetadata";

export const generateMetadata = pageMetadata("jobs");
export default function Page() {
  return <><Live page="jobs"><JobsTab /></Live><JobsFacts /></>;
}
