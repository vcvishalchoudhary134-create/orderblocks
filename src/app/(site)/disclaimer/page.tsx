import Doc from "@/components/Doc";
import { DISCLAIMER } from "@/content/legal";
import { SITE } from "@/content/site";

export const metadata = { title: "Disclaimer | OrderBlocks" };

export default function Page() {
  return <Doc {...DISCLAIMER} note={`Last updated ${SITE.legalUpdated}`} />;
}
