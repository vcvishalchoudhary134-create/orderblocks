import Doc from "@/components/Doc";
import MoreSections from "@/components/MoreSections";
import { SITE, STOCK_COUNT, type Section } from "@/content/site";

export const metadata = { title: "Updates | OrderBlocks" };

// Newest first. Add an entry when something users can see changes.
const UPDATES: Section[] = [
  ["3 December 2026", `First version: rankings for ${STOCK_COUNT} F&O stocks, order block charts, the market map, sectors, the trading journal and eight guides.`],
];

export default function Page() {
  return (
    <>
      <Doc eyebrow="Changelog" title="Updates" intro={`What has changed in ${SITE.name}.`} sections={UPDATES} />
      <MoreSections />
    </>
  );
}
