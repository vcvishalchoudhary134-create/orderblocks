import Doc from "@/components/Doc";
import { REFUNDS } from "@/content/legal";
import { SITE } from "@/content/site";

export const metadata = { title: "Refunds | OrderBlocks" };

export default function Page() {
  return <Doc {...REFUNDS} note={`Last updated ${SITE.legalUpdated}`} />;
}
