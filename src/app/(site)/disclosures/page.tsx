import Doc from "@/components/Doc";
import { DISCLOSURES } from "@/content/legal";
import { SITE } from "@/content/site";

export const metadata = { title: "Disclosures | OrderBlocks" };

export default function Page() {
  return <Doc {...DISCLOSURES} note={`Last updated ${SITE.legalUpdated}`} />;
}
