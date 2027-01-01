import { allArticles } from "./articles";
import { STOCK_COUNT } from "./site";

// Every public page another page can link to, with the name and one line shown on its card.
export const LINKS = {
  "/scanner": ["Live scanner", `All ${STOCK_COUNT} F&O stocks checked about every 2 minutes, the strongest shown first.`],
  "/order-block-charts": ["Order block charts", "Demand and supply zones and liquidity lines drawn on every chart."],
  "/strength-board": ["Strength board", "The top 20 bullish and bearish F&O stocks today, ranked best first."],
  "/market-map": ["Market map", "Every stock's path since the open, breadth and the sectors leading the day."],
  "/trading-journal": ["Trading journal", "Log trades, see P&L after charges and review your habits each week."],
  "/how-it-works": ["How a zone is found", "The exact written rules behind every zone, liquidity level and ranking."],
  "/pricing": ["Pricing", "A 30-day Starter plan, then Pro monthly or yearly. Nothing renews by itself."],
  "/blog": ["All guides", "Order blocks, liquidity and a routine for reading the market."],
  "/about": ["About OrderBlocks", "Why it exists, who it is for and how it stays on the right side of the rules."],
  "/contact": ["Contact", "Email or WhatsApp for questions about your account, a payment or a refund."],
  "/testimonials": ["Reviews", "What paying users say, published as they wrote it."],
  "/updates": ["Updates", "Every change users can see, newest first."],
  "/disclosures": ["Disclosures", "How the rankings and zones are calculated, and their limits."],
  "/blog/what-is-an-order-block": ["What is an order block?", "The candle behind a strong move, why traders watch it, and when it stops counting."],
  "/blog/how-to-read-the-chart": ["How to read an OrderBlocks chart", "Shaded zones, dashed lines, and the difference between fresh and tested."],
  "/blog/what-liquidity-means": ["What liquidity means on a chart", "Why price often reaches just past an old high or low before turning."],
  "/blog/the-first-return-to-a-zone": ["The first return to a zone", "What to look for when price comes back, and why distance matters."],
  "/blog/read-the-market-first": ["Read the market before the stock", "Use the market map and sectors to see whether a stock has company."],
  "/blog/order-blocks-for-option-buyers": ["Order blocks for option buyers", "A correct reading of the stock can still lose money in the option."],
  "/blog/a-daily-routine": ["A simple daily routine", "A few minutes of reading, in the same order each day."],
  "/blog/position-size-and-journal": ["Position size and the journal", "Decide the loss first, then the quantity, and keep a record."],
  "/articles": ["Blog", "Longer articles on order blocks, liquidity, breadth and trading process."],
} as const;

// A fixed page, or any blog article (its card text comes from the article itself).
export type LinkHref = keyof typeof LINKS | `/articles/${string}`;

export function linkInfo(href: LinkHref): readonly [string, string] {
  if (href in LINKS) return LINKS[href as keyof typeof LINKS];
  const a = allArticles().find((x) => `/articles/${x.slug}` === href);
  if (!a) throw new Error(`No page at ${href}`);
  return [a.title, a.description];
}
