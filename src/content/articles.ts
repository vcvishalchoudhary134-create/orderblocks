import { HINDI } from "./articles-hindi";
import { MORE } from "./articles-more";
import type { LinkHref } from "./links";
import { INSTRUMENTS, NON_FNO } from "@/lib/universe";
import { STOCK_COUNT, type Section } from "./site";
import { companyName, stockArticles } from "./stock-articles";

// Longer blog articles. Guides teach one idea each; articles go deeper into a topic.
// Education only: no tips, no buy or sell calls, no promised results.
export type Article = {
  slug: string;
  title: string;
  // The <title>, where it should be shorter than the heading or use the words people search for.
  seoTitle?: string;
  // Set for an article that is not in English.
  lang?: "hi";
  description: string;
  topic: string;
  // ISO date it was published.
  date: string;
  // ISO date of the last real change.
  updated?: string;
  takeaways: string[];
  sections: Section[];
  faq: [string, string][];
  related: LinkHref[];
};

const SECTOR_NAMES: Record<string, string> = { "Capital Mkts": "Capital markets", "Cap Goods": "Capital goods", "Auto Anc": "Auto parts", PSU: "Railways" };

// Every F&O stock we scan, grouped by sector: "Banks (12): HDFCBANK (HDFC Bank), ...".
function stocksBySector(): string[] {
  const groups = new Map<string, string[]>();
  for (const { symbol, sector: short, index } of INSTRUMENTS) {
    if (index || short === NON_FNO) continue;
    const sector = SECTOR_NAMES[short] ?? short;
    const name = companyName(symbol);
    groups.set(sector, [...(groups.get(sector) ?? []), name.toUpperCase() === symbol ? symbol : `${symbol} (${name})`]);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([sector, list]) => `${sector} (${list.length}): ${list.sort().join(", ")}.`);
}

const CORE: Article[] = [
  {
    slug: "order-block-vs-supply-and-demand-zone",
    title: "Order block vs supply and demand zone: what is the difference?",
    seoTitle: "Order Block vs Supply and Demand Zone: The Difference",
    description: "Order blocks and supply and demand zones are often used as if they mean the same thing. Here is how they differ, where they overlap and how each is drawn.",
    topic: "Concepts",
    date: "2026-12-10",
    takeaways: [
      "A supply or demand zone is any area where price turned sharply before.",
      "An order block is one precise way to draw that area: the last opposite candle before a strong move.",
      "The precise rule makes zones comparable between stocks and checkable by anyone.",
    ],
    sections: [
      ["Two names for a similar idea", "Both describe an area on the chart where price moved away quickly, on the idea that unfilled orders may still be waiting there. Traders who learned from different sources tend to use one name or the other."],
      ["How a supply or demand zone is usually drawn", "Most traders mark the base: the few small candles before a strong move, from the lowest low to the highest body. Different traders draw different boxes on the same chart, which is fine for one person but hard to compare."],
      ["How an order block is drawn", "An order block narrows the area to one candle: the last falling candle before a strong rise (demand), or the last rising candle before a strong fall (supply). Its high and low are the zone.", "OrderBlocks adds two conditions: the move must be large for that stock, and it must close beyond an earlier swing high or low. Small bounces do not count."],
      ["Which one is better?", "Neither is proven better. A wider supply and demand zone catches more turns but tells you less about where exactly to look. A narrow order block is more precise but price often goes slightly past it. What matters is using one definition consistently and checking it against your own record."],
      ["When either stops counting", "Both ideas fail the same way: when price closes through the far side of the zone. At that point the orders that were supposed to be there either filled or never existed."],
    ],
    faq: [
      ["Is an order block a smart money concept?", "The term is popular in smart money concepts (SMC) teaching. The pattern itself, a sharp move from a small base, has been described for decades under other names."],
      ["Do order blocks show real institutional orders?", "No. A price chart cannot show who placed which orders. Order blocks are patterns in candles, nothing more."],
      ["Can a zone be both supply and demand?", "Once price closes through a demand zone, some traders watch it as supply from the other side. OrderBlocks simply removes broken zones."],
    ],
    related: ["/blog/what-is-an-order-block", "/how-it-works", "/order-block-charts", "/articles/common-order-block-mistakes"],
  },
  {
    slug: "liquidity-sweep-explained",
    title: "Liquidity sweep meaning: why price runs past highs and lows",
    seoTitle: "Liquidity Sweep Meaning, With Example",
    description: "Liquidity sweep meaning in trading: price runs past an old high or low, triggers the stops there and closes back. With an example and how to tell it from a breakout.",
    topic: "Concepts",
    date: "2026-12-10",
    updated: "2027-01-01",
    takeaways: [
      "Stop-losses and breakout orders gather just past obvious highs and lows.",
      "A sweep is a move past that level that closes back inside.",
      "Wait for the candle close: a wick past a level is not a breakout.",
    ],
    sections: [
      ["Liquidity sweep meaning", "A liquidity sweep is when price moves past an old high or low, sets off the stop-loss and breakout orders waiting there, and then closes back on the side it came from. \"Liquidity\" here means those waiting orders. \"Sweep\" means they were used up in one quick move."],
      ["Where the orders sit", "Ask where most traders put a stop-loss on a long trade: just under the recent low. Breakout sellers put their entries in the same place. The result is a cluster of sell orders a little below every obvious low, and a cluster of buy orders a little above every obvious high."],
      ["What happens when price gets there", "When price touches the level, those orders fire together. A wave of selling below a low, or buying above a high, can push price further very quickly for a moment. Once the orders are used up, there may be nobody left to keep pushing."],
      ["What a sweep looks like", "One or two candles push past the level, often with a long wick, then the candle closes back on the original side. The level was taken but not kept. On OrderBlocks, the dashed lines on each chart are the highs and lows that have not been taken yet."],
      ["An example with numbers", "These numbers are made up to show the idea. A stock made a low of ₹250 in the morning. Later it falls to ₹248.60, where many stop-losses are triggered, and the same 5-minute candle closes at ₹251. Price broke ₹250 but did not stay below it: a sweep of the low.", "If that candle had closed at ₹248.60 and the next ones had stayed under ₹250, it would have been a breakdown, not a sweep."],
      ["Sweep or real breakout?", "The difference only shows after the candle closes. If price closes beyond the level and the next candles stay there, it was a breakout. If it closes back inside, it was a sweep. Reading it before the close is guessing."],
      ["Sweeps near a zone", "A sweep of an old low that happens just above a demand zone is one of the patterns traders watch most, because both ideas point at the same area. It is still only a description of what price did."],
    ],
    faq: [
      ["Is a liquidity sweep the same as a stop hunt?", "They describe the same move. \"Stop hunt\" suggests someone did it on purpose, which a chart cannot show."],
      ["Which timeframe shows sweeps best?", "They appear on every timeframe. On 5 minute candles they are frequent and small; on 15 minutes they are rarer and usually more meaningful."],
      ["Does OrderBlocks mark sweeps?", "It draws the untaken highs and lows as dashed lines, so you can see when price runs past one and comes back."],
    ],
    related: ["/blog/what-liquidity-means", "/articles/liquidity-sweep-in-hindi", "/articles/order-block-trading-strategy", "/order-block-charts", "/articles/order-block-vs-supply-and-demand-zone"],
  },
  {
    slug: "shortlist-intraday-fno-stocks",
    title: "How to shortlist intraday F&O stocks in 10 minutes",
    description: "A repeatable process to go from 200+ NSE F&O stocks to a short watchlist each morning, using breadth, sectors, strength and zones. Process only, no tips.",
    topic: "Process",
    date: "2026-12-10",
    takeaways: [
      "Wait 15 to 30 minutes after the open before ranking anything.",
      "Read the market, then sectors, then stocks, in that order.",
      "End with two or three names and a written zone for each, not twenty.",
    ],
    sections: [
      ["Why a shortlist", "There are more than 200 stocks in the NSE F&O segment. Nobody can watch them all, and watching too many leads to taking trades because something moved, not because it met your plan. A short list keeps your attention where your rules are."],
      ["Minute 0 to 2: the market", "Count how many stocks are up and down from the open. A strongly one-sided count is a broad day; a balanced count with a moving index means a few heavyweights are doing the work. Note which side the market favours."],
      ["Minute 2 to 4: sectors", "Look at which sectors are leading and lagging. Stocks in a leading sector have company; a stock moving against its sector is doing something unusual and may have its own news."],
      ["Minute 4 to 7: the strongest stocks", "Look at the top of the strength ranking on the side the market favours. Prefer stocks that moved cleanly and kept their move over ones that swung both ways. Pick five at most."],
      ["Minute 7 to 10: the zones", "Open each chart. Note the nearest zone, how far price is from it and the price that would prove your reading wrong. Drop any stock whose zone is so far away it is unlikely to matter today. What is left is your list."],
      ["During the day", "You do not need to stare at the charts. Check when price reaches one of the zones you wrote down. On OrderBlocks, the \"Only stocks at their zone\" switch does this for you."],
    ],
    faq: [
      ["Is this a trading strategy?", "No. It is a way to narrow down what to look at. What you trade, and whether you trade at all, is your decision."],
      ["Why not just use the top gainers list?", "Top gainers ignores how volatile a stock usually is and whether it kept its move. A 3% move in a quiet stock means more than 3% in a wild one."],
      ["Can I do this without OrderBlocks?", "Yes, with an exchange breadth page, sector indices and your own charts. It just takes longer than ten minutes."],
    ],
    related: ["/blog/a-daily-routine", "/blog/read-the-market-first", "/strength-board", "/market-map"],
  },
  {
    slug: "nse-fno-stock-list-explained",
    title: "NSE F&O stocks list: every stock, by sector",
    seoTitle: `NSE F&O Stocks List: All ${STOCK_COUNT} Stocks by Sector`,
    description: `The NSE F&O stocks list with all ${STOCK_COUNT} stocks we scan, symbol and company name, grouped by sector. Plus how stocks get on the list and why it changes.`,
    topic: "Market basics",
    date: "2026-12-10",
    updated: "2027-01-01",
    takeaways: [
      "Only stocks that meet SEBI's size and liquidity criteria get futures and options.",
      "NSE reviews the list and adds or removes stocks over time.",
      "F&O stocks are usually the most traded, which is why scanners focus on them.",
    ],
    sections: [
      [`All ${STOCK_COUNT} F&O stocks by sector`, "These are the stocks with futures and options that OrderBlocks scans. The sector groups are ours. NSE adds and removes stocks during the year, so check its website before you trade a contract.", ...stocksBySector()],
      ["What the F&O segment is", "The futures and options (F&O) segment lets traders buy and sell contracts on a stock instead of the stock itself. On NSE, only a selected group of stocks, a little over 200, has these contracts, along with indices such as NIFTY and BANKNIFTY."],
      ["How stocks get on the list", "SEBI sets eligibility criteria based on a stock's size, how much it trades and how easily large orders can be filled. NSE applies them and publishes circulars when stocks are added or removed. The criteria are revised from time to time, so the list changes."],
      ["Why it matters for intraday traders", "Stocks in the F&O segment are usually among the most liquid on the exchange: tighter spreads, more volume and more participants. Their moves are watched by many traders at once, which is one reason zones on these stocks are widely followed."],
      ["Lot sizes", "F&O contracts trade in lots, not single shares, and lot sizes are revised by the exchange. Before using futures or options, check the current lot size and the margin your broker asks for. A position sized for shares can be far too large as a lot."],
      ["What OrderBlocks scans", "OrderBlocks ranks every stock in the F&O segment, and its list is updated when the exchange changes the segment. You can also search any other NSE stock to open its chart with zones; those appear in a separate Non-F&O group and are not ranked."],
    ],
    faq: [
      ["How many stocks are in the F&O segment?", "A little over 200. The exact number changes when NSE adds or removes stocks."],
      ["Can a stock be removed from F&O?", "Yes. If it no longer meets the criteria, NSE stops issuing new contracts after a notice period."],
      ["Do I need to trade F&O to use OrderBlocks?", "No. The zones and rankings are on the stocks themselves. Many users trade the shares, not the contracts."],
    ],
    related: ["/scanner", "/blog/order-blocks-for-option-buyers", "/articles/shortlist-intraday-fno-stocks", "/strength-board"],
  },
  {
    slug: "market-breadth-for-intraday-traders",
    title: "Market breadth for intraday traders: reading up against down",
    description: "What market breadth is, how to read the count of rising and falling stocks during the day, and why a narrow index move behaves differently from a broad one.",
    topic: "Market basics",
    date: "2026-12-10",
    takeaways: [
      "Breadth is the count of rising stocks against falling ones.",
      "A broad move has most stocks agreeing; a narrow one is carried by a few.",
      "Breadth tells you whether a stock is moving with the crowd or against it.",
    ],
    sections: [
      ["What breadth measures", "The index tells you how far the market moved, weighted by company size. Breadth tells you how many stocks took part. Two days with the same NIFTY move can look completely different underneath."],
      ["A broad day", "Most stocks move the same way and most sectors agree. Moves tend to be shared, and a stock rising on such a day has plenty of company."],
      ["A narrow day", "The index moves, but the count of risers and fallers is close to even. A few heavy stocks are doing the work. Stocks outside that group may not follow the index at all."],
      ["Reading it during the day", "Breadth changes. A day that starts broad can narrow by midday as fewer stocks keep up. Watching the count move, not just its level, shows whether participation is growing or fading."],
      ["Using it with zones", "A demand zone on a stock that is rising with a broad market, in a leading sector, has the wind behind it. The same zone on a broad down day is going against the crowd. Neither is a signal; it is context for your own decision."],
    ],
    faq: [
      ["Is breadth the same as the advance–decline ratio?", "The advance–decline ratio is one way to express breadth: risers divided by fallers."],
      ["Which stocks does OrderBlocks count?", "The F&O stocks only, so the number is comparable from day to day."],
      ["Can breadth predict the close?", "No. It describes participation so far. It can change at any time."],
    ],
    related: ["/market-map", "/blog/read-the-market-first", "/articles/shortlist-intraday-fno-stocks", "/scanner"],
  },
  {
    slug: "common-order-block-mistakes",
    title: "7 common mistakes traders make with order blocks",
    description: "Drawing too many zones, ignoring the close, chasing price far from the zone and other habits that make order blocks less useful, with what to do instead.",
    topic: "Process",
    date: "2026-12-10",
    takeaways: [
      "Fewer, cleaner zones beat a chart full of boxes.",
      "A zone is useful when price returns to it, not while price is far away.",
      "Decide what would prove you wrong before price gets there.",
    ],
    sections: [
      ["1. Drawing a zone for every small move", "If every bounce gets a box, the chart fills with zones and price is always near one. Only moves that are large for the stock and break an earlier swing deserve a zone."],
      ["2. Keeping zones that have failed", "Once a candle closes through the far side of a zone, the idea behind it has failed. Leaving it on the chart invites you to trade a level that no longer means anything."],
      ["3. Chasing price far from the zone", "A stock 2% above its demand zone has already moved. Buying there because the zone exists below is not using the zone. Let price come back, or let the stock go."],
      ["4. Reading wicks as breaks", "A wick through a zone or a liquidity level is not a close. Many zones survive a quick poke. Judge on the candle close, on the timeframe you are using."],
      ["5. Ignoring the market", "A demand zone holds more easily when the market and the sector are rising. Trading every zone the same way regardless of the day ignores half the picture."],
      ["6. No plan for being wrong", "Before price reaches the zone, write down the price at which your reading is wrong. Deciding in the moment, with money on the line, rarely goes well."],
      ["7. Not keeping a record", "Without a journal you cannot know whether your zone trades make or lose money over time. Thirty logged trades tell you more than any article."],
    ],
    faq: [
      ["How many zones should a chart have?", "There is no fixed number, but the nearest one above and one below price matter most. OrderBlocks labels those two clearly."],
      ["Should I use 5 or 15 minute zones?", "Zones that appear on both come from larger moves. Many traders start from the 15 minute chart and use 5 minutes for detail."],
      ["Do these mistakes apply to supply and demand zones too?", "Yes. All seven apply however you draw the zones."],
    ],
    related: ["/blog/the-first-return-to-a-zone", "/blog/position-size-and-journal", "/articles/order-block-vs-supply-and-demand-zone", "/order-block-charts"],
  },
  {
    slug: "what-to-track-in-a-trading-journal",
    title: "What to track in a trading journal (and what to skip)",
    description: "The fields that make a trading journal useful for Indian F&O traders: setup, risk, R-multiple, charges and emotion, and how to review them each week.",
    topic: "Process",
    date: "2026-12-10",
    takeaways: [
      "Record the setup, the planned risk and how you felt, not only the P&L.",
      "Measure results in R (multiples of planned risk) to compare trades fairly.",
      "Review weekly, by setup, after at least 20 to 30 trades.",
    ],
    sections: [
      ["Why most journals stop", "Journals fail when they ask for too much. If logging a trade takes five minutes, you will stop by the second week. Track the few fields that change your decisions and skip the rest."],
      ["The fields that matter", "Date, stock, side, entry, exit, quantity and stop-loss are the basics. Add a setup name from a short fixed list, and one word for how you felt: calm, rushed, bored, angry. Those two fields are where the lessons are."],
      ["Use R, not just rupees", "R is your result divided by what you planned to risk. A trade that risked ₹1,000 and made ₹2,000 is +2R. R lets you compare a small trade with a big one, and shows whether your winners are larger than your losers."],
      ["Count the charges", "Brokerage, STT, exchange fees, GST and stamp duty add up, especially for frequent intraday trading. A strategy that looks profitable before charges can be negative after them. Use your contract note as the final figure."],
      ["What to skip", "Long notes about the market's mood, screenshots of every trade and dozens of tags. They feel productive but rarely change what you do next."],
      ["The weekly review", "Once a week, group trades by setup. For each one, look at the count, the share that made money and the average R. Keep the setups that work, drop or fix the ones that do not, and note one habit to work on next week."],
    ],
    faq: [
      ["Is a spreadsheet good enough?", "It can be, if you keep it up. A dedicated journal saves time on charges, R-multiples and the calendar view."],
      ["How many trades before the numbers mean anything?", "At least 20 to 30 per setup. Fewer than that and luck dominates."],
      ["Should I record trades I did not take?", "Some traders note setups they skipped. It shows whether hesitation is costing them."],
    ],
    related: ["/trading-journal", "/blog/position-size-and-journal", "/blog/a-daily-routine", "/articles/common-order-block-mistakes"],
  },
];

// About 200 words a minute.
export const readMins = (a: Pick<Article, "sections">) => Math.max(2, Math.round(a.sections.flat().join(" ").split(/\s+/).length / 200));

export const longDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

// Written articles, newest and most useful first.
export const ARTICLES: Article[] = [...MORE, ...HINDI, ...CORE];

// Written articles first, then one per scanned stock. This is the blog, page by page.
export const allArticles = (): Article[] => [...ARTICLES, ...stockArticles()];

export const PER_PAGE = 20;
export const pageCount = () => Math.ceil(allArticles().length / PER_PAGE);
