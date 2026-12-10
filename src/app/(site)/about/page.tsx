import Doc from "@/components/Doc";
import MoreSections from "@/components/MoreSections";
import { SITE, STOCK_COUNT, type Section } from "@/content/site";

export const metadata = { title: "About | OrderBlocks" };

const SECTIONS: Section[] = [
  ["Why it exists", `Opening ${STOCK_COUNT} charts by hand takes longer than most moves last. ${SITE.name} checks them all with the same rules and shows you the few worth a closer look.`],
  ["How it works", "Every ranking and zone comes from a written rule, and the rules are on the disclosures page. You can check any zone against the candles yourself."],
  ["Who it is for", "People who trade or study Indian F&O stocks and make their own decisions. It is not for anyone looking for tips or guaranteed returns."],
  ["Our regulatory position", `${SITE.business} is not registered with SEBI. ${SITE.name} does not give advice, manage money or place orders.`],
  ["Contact", `${SITE.business}, ${SITE.city}. Email: ${SITE.email}.`],
];

export default function Page() {
  return (
    <>
      <Doc eyebrow="About" title={`About ${SITE.name}`} intro="One screen that shows which F&O stocks are moving and where their zones are." sections={SECTIONS} />
      <MoreSections />
    </>
  );
}
