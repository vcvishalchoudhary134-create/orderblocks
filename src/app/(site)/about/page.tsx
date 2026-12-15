import type { Metadata } from "next";
import Doc from "@/components/Doc";
import { Cards, PageEnd } from "@/components/PageParts";
import { POSTS } from "@/content/posts";
import { SITE, STOCK_COUNT, type Section, SHARE } from "@/content/site";

const title = "About OrderBlocks: an NSE F&O Order Block Scanner | OrderBlocks";
const description = `Why ${SITE.name} exists, who it is for, the principles behind it and our regulatory position. Analysis only: no tips, no advice, no orders.`;

export const metadata: Metadata = { title, description, alternates: { canonical: "/about" }, openGraph: { ...SHARE, title, description, url: "/about" } };

const SECTIONS: Section[] = [
  ["Why it exists", `Opening ${STOCK_COUNT} charts by hand takes longer than most moves last. ${SITE.name} checks them all with the same rules and shows you the few worth a closer look.`, "The checking can be done by a computer. The deciding should stay with you."],
  ["How it works", "Every ranking and zone comes from a written rule, and the rules are on the disclosures page. You can check any zone against the candles yourself."],
  ["Who it is for", "People who trade or study Indian F&O stocks and make their own decisions. It is not for anyone looking for tips or guaranteed returns."],
  ["Our regulatory position", `${SITE.business} is not registered with SEBI. ${SITE.name} does not give advice, manage money or place orders.`],
];

const NUMBERS = [
  [String(STOCK_COUNT), "F&O stocks scanned"],
  ["~2 min", "between updates"],
  ["2", "timeframes: 5 and 15 min"],
  [String(POSTS.length), "free guides"],
] as const;

const PRINCIPLES = [
  ["Rules, not opinions", "Every zone and ranking comes from a published rule, applied the same way to every stock."],
  ["Facts, not calls", "We show what price has done. We never say what to buy or sell, or where to set a target."],
  ["Your decision", "The scanner narrows the list. Whether and how to trade stays entirely with you."],
  ["No lock-in", "Plans are one-time payments that end by themselves. No auto-debit, and a refund window."],
  ["Private by default", "Your journal and watchlist are yours. We never ask for broker logins or OTPs."],
  ["Plain language", "Every guide and screen is written so a new trader can follow it."],
] as const;

const FAQ = [
  ["Who runs OrderBlocks?", `${SITE.business}, based in ${SITE.city}. You can reach us at ${SITE.email}.`],
  ["Is OrderBlocks a SEBI-registered adviser?", "No. It is an analysis tool. It gives no investment advice or recommendations."],
  ["Where does the price data come from?", "From a broker's market data feed. Prices can be delayed, so always confirm them with your broker."],
  ["How do I suggest a feature?", "Write to us by email or WhatsApp. Changes that ship are listed on the updates page."],
] as const;

export default function Page() {
  return (
    <>
      <Doc eyebrow="About" title={`About ${SITE.name}`} intro="One screen that shows which F&O stocks are moving and where their zones are." sections={SECTIONS}>
        <dl className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
          {NUMBERS.map(([n, label]) => (
            <div key={label} className="card p-5">
              <dt className="font-serif text-3xl font-bold text-accent">{n}</dt>
              <dd className="mt-1 text-sm text-muted">{label}</dd>
            </div>
          ))}
        </dl>
      </Doc>
      <Cards title="What we stand by" items={PRINCIPLES} columns={3} tone="panel" />
      <div className="pt-16" />
      <PageEnd path="/about" name="About" faq={FAQ} related={["/how-it-works", "/scanner", "/pricing", "/updates", "/contact", "/disclosures"]} />
    </>
  );
}
