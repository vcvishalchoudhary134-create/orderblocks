import Doc from "@/components/Doc";
import { PRIVACY } from "@/content/legal";
import { SITE } from "@/content/site";

export const metadata = { title: "Privacy | OrderBlocks" };

export default function Page() {
  return <Doc {...PRIVACY} note={`Last updated ${SITE.legalUpdated}`} />;
}
