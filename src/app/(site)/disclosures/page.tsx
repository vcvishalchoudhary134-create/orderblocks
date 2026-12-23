import Doc from "@/components/Doc";
import { DISCLOSURES } from "@/content/legal";
import { SITE } from "@/content/site";

export const metadata = {
  title: "Disclosures | OrderBlocks",
  description: "How OrderBlocks ranks stocks and finds zones, where its prices come from, conflicts of interest, and how reviews are published.",
  alternates: { canonical: "/disclosures" },
};

export default function Page() {
  return <Doc {...DISCLOSURES} note={`Last updated ${SITE.legalUpdated}`} />;
}
