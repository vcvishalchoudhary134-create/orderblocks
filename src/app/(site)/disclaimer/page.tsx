import Doc from "@/components/Doc";
import { DISCLAIMER } from "@/content/legal";
import { SITE } from "@/content/site";

export const metadata = {
  title: "Disclaimer | OrderBlocks",
  description: "OrderBlocks is a charting and scanning tool, not investment advice. It is not SEBI-registered; read the risks of trading NSE F&O.",
  alternates: { canonical: "/disclaimer" },
};

export default function Page() {
  return <Doc {...DISCLAIMER} note={`Last updated ${SITE.legalUpdated}`} />;
}
