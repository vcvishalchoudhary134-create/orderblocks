import type { Section } from "./site";

export type Post = { slug: string; title: string; summary: string; topic: string; diagram?: boolean; sections: Section[] };

export const POSTS: Post[] = [
  {
    slug: "what-is-an-order-block",
    title: "What is an order block?",
    summary: "The candle behind a strong move, why traders watch it, and when it stops counting.",
    topic: "Basics",
    diagram: true,
    sections: [
      ["The short answer", "An order block is the last candle against the trend before price moves away strongly. Before a sharp rise, it is the last falling candle. Before a sharp fall, it is the last rising candle.", "The high and low of that candle become a zone. Below price it is called demand, and above price it is called supply."],
      ["Why traders watch it", "The idea is that large buyers or sellers were active there, and some may still have orders waiting. A price chart cannot prove this. What it can show is where the last strong move began."],
      ["When it counts", "A small bounce is not enough. OrderBlocks needs a move that is large for that stock and that closes beyond an earlier swing high or low."],
      ["When it is finished", "If a candle closes through the far side of the zone, the idea has failed and the zone is removed from the chart."],
    ],
  },
  {
    slug: "how-to-read-the-chart",
    title: "How to read an OrderBlocks chart",
    summary: "Shaded zones, dashed lines, and the difference between fresh and tested.",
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
    topic: "Routine",
    sections: [
      ["Start from the loss", "Choose the most you are willing to lose on one trade. Divide it by the distance between your entry and the price where you would exit if wrong. The answer is your quantity.", "Example: you accept a loss of ₹1,000, with entry at 500 and exit at 495. The distance is ₹5, so the quantity is 200. If one F&O lot is larger than that, the trade is too large for you."],
      ["Give every trade a setup name", "Use a few fixed names, such as \"first return\" or \"breakout\". After 30 trades, you can see which one is costing you money."],
      ["Read totals, not single days", "One good day says little. Look at the month's total and the share of trades that made money, together."],
    ],
  },
];
