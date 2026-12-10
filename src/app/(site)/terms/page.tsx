import Doc from "@/components/Doc";
import { TERMS } from "@/content/legal";
import { SITE } from "@/content/site";

export const metadata = { title: "Terms | OrderBlocks" };

export default function Page() {
  return <Doc {...TERMS} note={`Last updated ${SITE.legalUpdated}`} />;
}
