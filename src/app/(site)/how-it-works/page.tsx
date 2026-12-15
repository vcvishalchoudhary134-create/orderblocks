import type { Metadata } from "next";
import Link from "next/link";
import { Cards, PageEnd } from "@/components/PageParts";
import ZoneDiagram from "@/components/ZoneDiagram";
import { STOCK_COUNT, SHARE } from "@/content/site";

const title = "How an Order Block Zone Is Found: The Exact Rules | OrderBlocks";
const description = `How OrderBlocks finds order block (supply and demand) zones and ranks the strongest of ${STOCK_COUNT} NSE F&O stocks: the written rules behind every zone, liquidity level and strength score.`;

export const metadata: Metadata = {
  title, description,
  alternates: { canonical: "/how-it-works" },
  openGraph: { ...SHARE, title, description, url: "/how-it-works" },
};

const heading = "font-serif font-bold tracking-tight";
const eyebrow = "text-xs font-semibold uppercase tracking-[0.18em] text-accent";

const STEPS = [
  [STOCK_COUNT, "F&O stocks scanned", "About every 2 minutes while the market is open."],
  [20, "ranked on each side", "By how far they moved in one direction. Choppy stocks are left out."],
  [3, "strongest shown as charts", "Each with its nearest zone already marked."],
] as const;

const RULES = [
  ["Demand zone", "The last falling candle before a strong rise that closes above an earlier swing high."],
  ["Supply zone", "The last rising candle before a strong fall that closes below an earlier swing low."],
  ["When a zone ends", "When a candle closes through the far side of the zone, it is removed from the chart."],
  ["Liquidity levels", "Earlier highs and lows that price has not taken out yet, where stop-losses tend to sit."],
  ["Liquidity sweep", "Price pokes past one of those levels and closes back inside: the stops were taken, the move was not kept."],
  ["Strength score", "Today's move from the open divided by the stock's normal daily range, reduced by the share of the move it gave back. 100 is a full normal day in one direction."],
] as const;

const GLOSSARY = [
  ["Order block", "The last candle against the trend before a strong move. Its high and low become the zone."],
  ["Fresh zone", "A zone price has not come back to since it formed."],
  ["Tested zone", "A zone price has returned to at least once, and that has held so far."],
  ["Swing high / low", "A candle with lower highs (or higher lows) on both sides: a turning point on the chart."],
  ["Normal daily range", "How far the stock usually moves in a day, averaged over recent days."],
  ["Breadth", "How many F&O stocks are up from the open against how many are down."],
] as const;

const FAQ = [
  ["Why use written rules instead of an expert drawing zones?", "So every stock is treated the same way and you can check any zone yourself. Two people drawing by hand rarely agree."],
  ["How often are zones recalculated?", "With every scan, about every 2 minutes while the market is open, on 5 and 15 minute candles."],
  ["Why did a zone disappear from my chart?", "A candle closed through its far side, so by the rule the zone has failed and is removed."],
  ["Can the rules change?", "They can be improved over time. Changes to the rules are noted on the updates page and in the disclosures."],
  ["Is a high strength score a reason to buy?", "No. It describes how a stock has moved so far today. It is not advice and says nothing certain about what comes next."],
] as const;

export default function Page() {
  return (
    <div className="overflow-x-clip">
      <section className="mx-auto grid max-w-[1280px] items-center gap-14 px-6 pb-16 pt-14 md:px-12 lg:grid-cols-2">
        <div>
          <p className={eyebrow}>How it works</p>
          <h1 className={`${heading} mt-4 text-4xl md:text-6xl`}>How an order block zone is found</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/75">
            Every zone and every ranking comes from a written rule, applied the same way to all {STOCK_COUNT} F&O stocks. Nothing is drawn by hand, and you can check any zone against the candles yourself.
          </p>
        </div>
        <div className="card p-6">
          <h2 className="text-lg font-semibold">A demand zone, step by step</h2>
          <div className="mt-4"><ZoneDiagram /></div>
        </div>
      </section>

      <section className="border-y border-line bg-panel/60">
        <div className="mx-auto max-w-[1280px] px-6 py-16 md:px-12">
          <h2 className={`${heading} text-3xl md:text-5xl`}>From {STOCK_COUNT} stocks to a few</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {STEPS.map(([n, name, text]) => (
              <li key={name}>
                <span className="font-serif text-6xl font-medium text-accent">{n}</span>
                <p className="mt-2 text-lg font-semibold">{name}</p>
                <p className="mt-1 text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 py-16 md:px-12">
        <h2 className={`${heading} text-3xl md:text-4xl`}>The rules</h2>
        <dl className="mt-8 grid gap-4 md:grid-cols-2">
          {RULES.map(([name, text]) => (
            <div key={name} className="card p-6">
              <dt className="text-lg font-semibold">{name}</dt>
              <dd className="mt-2 leading-relaxed text-ink/70">{text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-8 text-sm text-muted">
          Zones are patterns in price candles, not real order data, and they do not predict what price will do. Prices can be delayed. Full details are on the <Link href="/disclosures" className="text-accent underline underline-offset-4">disclosures page</Link>.
        </p>
      </section>

      <Cards title="Words used on the charts" items={GLOSSARY} columns={3} tone="panel" />
      <div className="pt-16" />
      <PageEnd path="/how-it-works" name="How a zone is found" faq={FAQ} related={["/blog/what-is-an-order-block", "/order-block-charts", "/blog/what-liquidity-means", "/strength-board", "/disclosures", "/scanner"]} />
    </div>
  );
}
