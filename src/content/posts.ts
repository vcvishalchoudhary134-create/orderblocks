import type { Section } from "./site";
import type { LinkHref } from "./links";

// seoTitle: the <title>, where it should say more than the heading. updated: when this guide was last changed.
// description: the search-result snippet (about 150 characters, with the search term); summary stays the on-page intro.
export type Post = { slug: string; title: string; summary: string; description: string; topic: string; seoTitle?: string; updated?: string; diagram?: boolean; sections: Section[] };

export const POSTS: Post[] = [
  {
    slug: "what-is-an-order-block",
    title: "What is an order block?",
    seoTitle: "What Is an Order Block in Trading? With Example",
    updated: "2027-01-01",
    summary: "The candle behind a strong move: how to identify it, an example with numbers, and when it stops counting.",
    description: "What is an order block in trading? How to identify one in 5 steps, an example with numbers, bullish vs bearish, and when the zone stops counting.",
    topic: "Basics",
    diagram: true,
    sections: [
      ["The short answer", "An order block is the last candle against the trend before price moves away strongly. Before a sharp rise, it is the last falling candle. Before a sharp fall, it is the last rising candle.", "The high and low of that candle become a zone. Below price it is called demand, and above price it is called supply."],
      ["Bullish and bearish order blocks", "A bullish order block is the last falling candle before a strong rise. Its zone sits below price, so it is a demand zone. Traders watch whether price turns up when it comes back.", "A bearish order block is the last rising candle before a strong fall. Its zone sits above price, so it is a supply zone. Traders watch whether price turns down when it comes back."],
      ["How to identify an order block", "1. Find a move that is large for that stock, not just a few normal candles in a row.", "2. Check that a candle in that move closed beyond an earlier swing high (for a rise) or swing low (for a fall). A wick past the level is not enough.", "3. Go back to where the move started and find the last candle of the opposite colour.", "4. Mark the high and the low of that candle, wicks included. The space between them is the zone.", "5. Look at every candle since then. If one has closed through the far side, the zone is finished. If price has not come back at all, the zone is fresh."],
      ["An example with numbers", "These numbers are made up to show the steps. A stock has a recent swing high at ₹508. It drifts down, and one falling 5-minute candle has a high of ₹502 and a low of ₹499. The next candles climb fast, and one closes at ₹511, above the old high.", "That falling candle is the order block, and its zone is ₹499 to ₹502. If price later dips to ₹501.50, it is back inside the zone. If a candle then closes at ₹498, below the low, the zone has failed. If price instead moves back up, the zone has held this time. Neither result can be known in advance."],
      ["Why traders watch it", "The idea is that large buyers or sellers were active there, and some may still have orders waiting. A price chart cannot prove this. What it can show is where the last strong move began."],
      ["When it counts", "A small bounce is not enough. OrderBlocks needs a move that is large for that stock and that closes beyond an earlier swing high or low."],
      ["When it is finished", "If a candle closes through the far side of the zone, the idea has failed and the zone is removed from the chart."],
      ["Order block and fair value gap", "They mark different parts of the same move. An order block is the candle the move started from. A fair value gap is the space the move left behind, where the wicks of the candles on either side of a big candle do not meet. Many traders look at both, but a chart can have one without the other."],
      ["Finding order blocks on NSE stocks", "You can mark them by hand on any candle chart with the five steps above. It is good practice, but slow across more than 200 F&O stocks. OrderBlocks applies the same rules to every F&O stock, NIFTY and BANKNIFTY while the market is open, and its screener can show only the stocks at their zone."],
    ],
  },
  {
    slug: "how-to-read-the-chart",
    title: "How to read an OrderBlocks chart",
    summary: "Shaded zones, dashed lines, and the difference between fresh and tested.",
    description: "How to read an OrderBlocks chart: demand and supply zones, fresh vs tested zones, dashed liquidity lines, and why to check the 15-minute chart too.",
    topic: "Using OrderBlocks",
    sections: [
      ["Start with the two labelled zones", "The stronger areas marked Demand and Supply are the nearest zones below and above the current price. Fainter areas are other zones that are still open."],
      ["Fresh or tested", "Fresh means price has not come back to the zone since it formed. Tested means it has come back at least once and the zone has held so far."],
      ["Dashed lines", "These are recent highs and lows that price has not crossed again. Stop orders often sit near them, so price can move fast when it gets there."],
      ["Check 15 minutes too", "Switch from 5 to 15 minutes. A zone that appears on both started a larger move than one that appears only on the smaller chart."],
    ],
  },
  {
    slug: "what-liquidity-means",
    title: "What liquidity means on a chart",
    summary: "Why price often reaches just past an old high or low before turning.",
    description: "What liquidity means on a chart: why stop-losses gather at old highs and lows, why price sweeps just past them, and how to read a breakout safely.",
    topic: "Basics",
    sections: [
      ["Orders gather at obvious places", "Many traders put a stop-loss just below a recent low or just above a recent high. Breakout traders put their entries in the same places. Together, those waiting orders are called liquidity."],
      ["The quick move past a level", "When price crosses the level, those orders trigger together. Price can jump, then reverse once they are used up. This is why a break of one or two candles is easy to misread."],
      ["How to use it", "Before reading a breakout, wait for the candle to close. Then see whether price stays beyond the level or comes straight back."],
    ],
  },
  {
    slug: "the-first-return-to-a-zone",
    title: "The first return to a zone",
    summary: "What to look for when price comes back, and why distance matters.",
    description: "The first return to an order block zone: why distance from the zone matters, what a retest can look like, and how to find stocks at their zone.",
    topic: "Basics",
    sections: [
      ["Let price come to you", "A stock that is 2% above its demand zone has already moved. The zone only becomes useful when price returns to it."],
      ["What a return can look like", "Price may slow down, leave long wicks and turn. It may also go straight through. Neither is certain, so decide beforehand what would prove your reading wrong."],
      ["Find them quickly", "Tick \"Only stocks at their zone\" at the top of the dashboard. Both sides then show only stocks that are inside or very close to their zone."],
    ],
  },
  {
    slug: "read-the-market-first",
    title: "Read the market before the stock",
    summary: "Use the market map and the sector table to see whether a stock has company.",
    description: "Read the market before the stock: use market breadth, the market map and sector moves to see whether an NSE F&O stock is moving with or against the market.",
    topic: "Using OrderBlocks",
    sections: [
      ["Count both sides", "The bar at the top shows how many stocks are up and down from the open. If 100 of 140 are down, a rising stock is moving against the market."],
      ["Look at the shape", "On the market map, a tall pile near the centre means a quiet day. Dots far to one side are the stocks doing something different."],
      ["Then check the sector", "If most of a sector is moving together, the cause is probably shared. If one stock moves alone, look for news about that company."],
    ],
  },
  {
    slug: "order-blocks-for-option-buyers",
    title: "Order blocks for option buyers",
    summary: "A correct reading of the stock can still lose money in the option.",
    description: "Order blocks for option buyers: why time decay can lose money even when the zone holds, checking spread and volume, and sizing for being wrong.",
    topic: "Options",
    sections: [
      ["Time works against you", "An option loses value as expiry gets closer. If the stock waits inside a zone for two hours, the option can fall even when the zone holds."],
      ["Read the stock, then the option", "Find the zone on the stock chart first. Then check the option's spread and volume. A wide gap between the buy and sell price is a cost you pay on every trade."],
      ["Know the cost of being wrong", "Work out what the option would be worth if the stock closed through the zone. If that loss is too large for you, the position is too large."],
    ],
  },
  {
    slug: "a-daily-routine",
    title: "A simple daily routine",
    summary: "A few minutes of reading, in the same order each day.",
    description: "A simple daily routine for intraday F&O traders: wait 15 minutes, read the market, sectors and strongest stocks, note the zone, then journal the trades.",
    topic: "Routine",
    sections: [
      ["After the first 15 minutes", "Rankings jump around at the open. Let the first few candles finish before you read them."],
      ["Work from large to small", "Check how many stocks are up and down, then the sectors, then the strongest stocks. Choose two or three, not twenty."],
      ["Write down the zone", "For each stock, note the zone and the price that would prove you wrong. If price never reaches the zone, there is nothing to do."],
      ["After the close", "Add your trades to the journal while you still remember why you took them."],
    ],
  },
  {
    slug: "position-size-and-journal",
    title: "Position size and the journal",
    summary: "Decide the loss first, then the quantity, and keep a record.",
    description: "Position sizing for F&O trades: decide the loss first, work out the quantity from your stop, name every setup and read monthly totals in a trading journal.",
    topic: "Routine",
    sections: [
      ["Start from the loss", "Choose the most you are willing to lose on one trade. Divide it by the distance between your entry and the price where you would exit if wrong. The answer is your quantity.", "Example: you accept a loss of ₹1,000, with entry at 500 and exit at 495. The distance is ₹5, so the quantity is 200. If one F&O lot is larger than that, the trade is too large for you."],
      ["Give every trade a setup name", "Use a few fixed names, such as \"first return\" or \"breakout\". After 30 trades, you can see which one is costing you money."],
      ["Read totals, not single days", "One good day says little. Look at the month's total and the share of trades that made money, together."],
    ],
  },
];

// The parts of each guide page around the text: the short version, questions and what to read next.
export type PostMore = { takeaways: string[]; faq: [string, string][]; related: LinkHref[] };

export const POST_MORE: Record<string, PostMore> = {
  "what-is-an-order-block": {
    takeaways: ["An order block is the last opposite candle before a strong move.", "Below price it is a demand zone; above price, a supply zone.", "It stops counting once a candle closes through its far side."],
    faq: [
      ["Is an order block the same as a support level?", "Similar idea, different drawing. Support is usually a line from past lows; an order block is a zone from one specific candle before a strong move."],
      ["Do order blocks work on every timeframe?", "They can be drawn on any timeframe. OrderBlocks uses 5 and 15 minute candles for intraday reading."],
      ["Does price always react at an order block?", "No. Price often goes straight through. A zone is a place to watch, not a promise."],
    ],
    related: ["/blog/how-to-read-the-chart", "/articles/order-block-trading-strategy", "/articles/order-block-trading-in-hindi", "/blog/the-first-return-to-a-zone", "/how-it-works", "/order-block-charts"],
  },
  "how-to-read-the-chart": {
    takeaways: ["The labelled zones are the nearest ones below and above price.", "Fresh means untouched; tested means price has been back once.", "Dashed lines are old highs and lows where stop orders gather."],
    faq: [
      ["Why are some zones fainter?", "They are older zones that are still open but further from the current price."],
      ["Why does a zone appear on 5 minutes but not 15?", "The move that made it was too small to count on the larger timeframe."],
      ["What does \"0.8% away\" mean?", "How far the current price is from the near edge of its nearest zone. \"At zone\" means within 0.15%."],
    ],
    related: ["/blog/what-is-an-order-block", "/blog/what-liquidity-means", "/order-block-charts", "/scanner"],
  },
  "what-liquidity-means": {
    takeaways: ["Liquidity is the pile of stop and entry orders near obvious highs and lows.", "Price often pokes past those levels, then turns once the orders are used up.", "Wait for the candle to close before reading a breakout."],
    faq: [
      ["What is a liquidity sweep?", "Price moves just past a level, triggers the orders there, and closes back inside. The level was taken but not kept."],
      ["Is a sweep a signal to trade?", "No. It describes what price did. What you do with it is your decision."],
      ["Where does OrderBlocks draw liquidity?", "As dashed lines at recent highs and lows that price has not crossed again."],
    ],
    related: ["/blog/how-to-read-the-chart", "/blog/the-first-return-to-a-zone", "/how-it-works", "/order-block-charts"],
  },
  "the-first-return-to-a-zone": {
    takeaways: ["A zone is useful when price comes back to it, not while price is far away.", "Decide before the return what would prove your reading wrong.", "\"Only stocks at their zone\" lists the stocks that are there now."],
    faq: [
      ["Why does the first return matter more than later ones?", "Each return uses up some of whatever interest was at the zone. Many traders treat the first return as the cleanest."],
      ["How close is \"at the zone\"?", "Inside the zone, or within 0.15% of its near edge."],
      ["What if price goes straight through?", "Then the zone has failed. Once a candle closes through its far side, it is removed."],
    ],
    related: ["/blog/what-is-an-order-block", "/blog/a-daily-routine", "/scanner", "/strength-board"],
  },
  "read-the-market-first": {
    takeaways: ["Count how many stocks are up and down before looking at any one stock.", "A stock moving with its sector usually has a shared reason.", "A stock moving alone often has its own news."],
    faq: [
      ["What counts as a broad day?", "When most F&O stocks move the same way and most sectors agree."],
      ["Should I avoid stocks moving against the market?", "That is your decision. It helps to know you are going against the crowd when you choose one."],
      ["Where do I see sectors?", "In the sector list next to the market map, with each sector's average move."],
    ],
    related: ["/market-map", "/blog/a-daily-routine", "/strength-board", "/scanner"],
  },
  "order-blocks-for-option-buyers": {
    takeaways: ["Option value falls with time, even if the stock waits at the zone.", "Check the option's spread and volume before using it.", "Work out the loss if the stock closes through the zone, before you buy."],
    faq: [
      ["Does OrderBlocks show option chains?", "No. It reads the stock. Option prices come from your broker."],
      ["Which strike should I pick?", "We cannot say. That is advice, and it depends on your own risk."],
      ["Why can I lose money when the zone holds?", "Time decay and a wide spread can cost more than the stock's move gives back."],
    ],
    related: ["/blog/position-size-and-journal", "/blog/the-first-return-to-a-zone", "/strength-board", "/trading-journal"],
  },
  "a-daily-routine": {
    takeaways: ["Wait for the first 15 minutes before reading the rankings.", "Go from market, to sector, to stock, and pick only two or three.", "Write the zone and the wrong-price down before the move."],
    faq: [
      ["How long does the routine take?", "About ten minutes after the open, and five after the close for the journal."],
      ["Why not use the rankings at 9:15?", "The first candles are noisy and the order changes quickly. It settles after the first 15 to 30 minutes."],
      ["What should I write in the journal?", "Entry, exit, stop, the setup name and how you felt. The why matters more than the number."],
    ],
    related: ["/blog/read-the-market-first", "/blog/position-size-and-journal", "/market-map", "/trading-journal"],
  },
  "position-size-and-journal": {
    takeaways: ["Choose the loss first, then divide by the stop distance to get the quantity.", "If one lot is larger than that, the trade is too big for you.", "Name your setups so you can compare them after 30 trades."],
    faq: [
      ["How much should I risk per trade?", "We cannot tell you. Many traders keep it to a small, fixed share of their capital so a losing run does not end their trading."],
      ["Does the journal work out position size?", "Yes. The risk calculator sizes a position from your stop and the most you are willing to lose."],
      ["Why look at totals instead of single days?", "One day is mostly noise. A month of trades shows what is actually working."],
    ],
    related: ["/trading-journal", "/blog/a-daily-routine", "/blog/order-blocks-for-option-buyers", "/pricing"],
  },
};
