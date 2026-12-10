import { STOCK_COUNT } from "./site";

// One public page per product feature. Each targets the words Indian traders search for (Google Trends, India):
// "order block" (rising), "intraday stocks", "supply demand zone", "stock scanner".
export type Feature = {
  slug: string;
  menu: string;
  // <title> and the search-result snippet.
  seoTitle: string;
  description: string;
  eyebrow: string;
  title: string;
  intro: string;
  // Where the button leads: the live app page for this feature.
  app: string;
  cta: string;
  // A phone screenshot (780×1640) or a desktop one (1440×900).
  image: string;
  wide?: boolean;
  alt: string;
  points: [string, string][];
  steps: [string, string][];
  faq: [string, string][];
};

export const FEATURE_PAGES: Feature[] = [
  {
    slug: "scanner",
    menu: "Live scanner",
    seoTitle: "Order Block Scanner for NSE F&O Stocks, Live | OrderBlocks",
    description: `Live order block scanner for all ${STOCK_COUNT} NSE F&O stocks: the strongest intraday buyers and sellers, their supply and demand zones and liquidity levels, updated about every 2 minutes.`,
    eyebrow: "Live scanner",
    title: "Order block scanner for NSE F&O stocks",
    intro: `All ${STOCK_COUNT} F&O stocks checked with the same rules, about every 2 minutes. You see the few that are moving hardest, with their order block zones already drawn.`,
    app: "/app",
    cta: "Open the live scanner",
    image: "/shots/app-scanner.jpg",
    wide: true,
    alt: "The OrderBlocks scanner: market map, ranked stocks and their charts on one screen",
    points: [
      ["All F&O stocks, one screen", `${STOCK_COUNT} stocks plus NIFTY and BANKNIFTY, scanned while the market is open.`],
      ["Strongest on each side", "The top bullish and bearish stocks of the day, ranked by how cleanly they moved."],
      ["Zones already drawn", "Each stock opens with its nearest demand or supply zone and how far price is from it."],
      ["Only stocks at their zone", "One tick hides everything except the stocks sitting at their zone right now."],
    ],
    steps: [
      ["Read the market", "Check the market map: is the day broad or carried by a few sectors?"],
      ["Pick from the leaders", "Look at the top of the strength board on the side the market favours."],
      ["Check the zone", "Open the chart, see where the zone is and how far price is from it, then decide yourself."],
    ],
    faq: [
      ["Is the order block scanner free?", "You can create a free account and use it. During the launch preview every feature is open; later, free accounts see the top 3 on each side."],
      ["How often does the scanner update?", "About every 2 minutes while the NSE market is open. Prices can be delayed, so confirm them with your broker."],
      ["Does it give buy or sell signals?", "No. It ranks stocks and marks zones with fixed, published rules. It never tells you what to trade."],
      ["Which stocks does it cover?", `All ${STOCK_COUNT} stocks in the NSE F&O segment, plus NIFTY and BANKNIFTY for context.`],
    ],
  },
  {
    slug: "order-block-charts",
    menu: "Order block charts",
    seoTitle: "Order Block Charts: Supply and Demand Zones for F&O Stocks | OrderBlocks",
    description: "Order block charts for NSE F&O stocks with supply and demand zones, fresh and tested zones, and liquidity levels drawn for you on 5 and 15 minute candles.",
    eyebrow: "See the zone",
    title: "Order block charts with supply and demand zones",
    intro: "See where the last strong move began, and how far price is from it now. Every chart opens with the zones already drawn, so you spend your time deciding, not drawing boxes.",
    app: "/app",
    cta: "Open a chart",
    image: "/shots/chart.png",
    alt: "Stock chart with shaded demand and supply zones",
    points: [
      ["Demand and supply zones", "Drawn from the last opposite candle before a strong move: the order block."],
      ["Fresh and tested", "A zone price has come back to is marked, so you know which ones are untouched."],
      ["Liquidity lines", "Highs and lows price has not taken out yet, where stop-losses tend to sit."],
      ["5 and 15 minute candles", "Switch timeframes; the zones are recalculated for each one."],
    ],
    steps: [
      ["Find the strong move", "A move that is large for that stock and closes beyond an earlier swing."],
      ["Mark the last opposite candle", "The last red candle before a strong rise (demand) or green before a strong fall (supply)."],
      ["Watch the return", "When price comes back to the zone, you see it on the chart and in the scanner."],
    ],
    faq: [
      ["What is an order block?", "The last opposite-coloured candle before a strong move. Traders watch it because price often reacts when it returns there."],
      ["Is an order block the same as a supply or demand zone?", "Closely related. A demand zone sits below price and a supply zone above; an order block is one precise way to draw them."],
      ["Are the zones drawn by hand?", "No. They come from fixed rules applied to price candles, so every chart is treated the same way."],
      ["Do the zones use real order data?", "No. They are calculated from price candles only, not from exchange order books."],
    ],
  },
  {
    slug: "strength-board",
    menu: "Strength board",
    seoTitle: "Strongest F&O Stocks Today: Intraday Strength Board | OrderBlocks",
    description: `The strongest intraday F&O stocks today on each side: the top 20 bullish and top 20 bearish of ${STOCK_COUNT} NSE stocks, ranked by a one-directional strength score, with volume at each price.`,
    eyebrow: "Find the leaders",
    title: "Strongest intraday F&O stocks today",
    intro: `The strongest of ${STOCK_COUNT} F&O stocks on each side, ranked best first. Strength measures how far a stock has moved from the open against a normal day, and how much of that move it has kept.`,
    app: "/app",
    cta: "See today's strongest stocks",
    image: "/shots/board.png",
    alt: "Ranked bullish stocks with their charts",
    points: [
      ["Top 20 on each side", "The 20 strongest bullish and the 20 strongest bearish stocks, updated through the day."],
      ["Choppy stocks left out", "A stock that swung up and down scores low, even if it ends far from the open."],
      ["Volume at each price", "See where most of today's trading happened behind every stock."],
      ["Top 3 as charts", "The three strongest on each side open as full charts with their zone."],
    ],
    steps: [
      ["Move from the open", "How far the stock has moved today, compared with its normal daily range."],
      ["How much it kept", "A move that gave most of itself back scores lower than one that held."],
      ["Ranked best first", "Both sides sorted by the score, so the cleanest movers are on top."],
    ],
    faq: [
      ["Is the strength score a prediction?", "No. It describes how a stock has already moved today. It says nothing certain about what happens next."],
      ["Are these intraday stock tips?", "No. It is a ranking by a published rule, not advice. What you do with it is your decision."],
      ["When is the board most useful?", "After the first 30 minutes, once the leaders of the day have shown themselves."],
      ["Does it include index stocks?", `It covers all ${STOCK_COUNT} F&O stocks. NIFTY and BANKNIFTY are shown for comparison, not ranked.`],
    ],
  },
  {
    slug: "market-map",
    menu: "Market map",
    seoTitle: "F&O Market Map: Sector Strength and Market Breadth Today | OrderBlocks",
    description: "See the whole NSE F&O market at once: every stock's path since the open, how many are up against down, and which sectors are leading or lagging today.",
    eyebrow: "Read the market",
    title: "F&O market map: sectors and breadth today",
    intro: "Read the whole market before you pick a stock. One picture shows whether the day is broad or narrow, and which sectors are carrying it.",
    app: "/app",
    cta: "Open the market map",
    image: "/shots/map.png",
    alt: "Every stock's path since the open, with the sectors",
    points: [
      ["Every stock's path", "Each F&O stock's move since the open on one chart, next to NIFTY and BANKNIFTY."],
      ["Up against down", "How many stocks are up and how many are down, at a glance."],
      ["Sectors", "Which sectors are leading and which are lagging today, with their average move."],
      ["Leaders by name", "The best and worst stock of the day are named at each end of the map."],
    ],
    steps: [
      ["Breadth first", "Many stocks moving together is a broad day; a few doing the work is a narrow one."],
      ["Then sectors", "See which groups are carrying the index and which are holding it back."],
      ["Then stocks", "Pick from the strongest names in the sectors that lead."],
    ],
    faq: [
      ["What is market breadth?", "How many stocks are rising compared with how many are falling. It shows how wide a move is."],
      ["Which sectors are shown?", "The sectors of the NSE F&O stocks, such as banks, IT, metals, pharma and auto."],
      ["How is a sector's move worked out?", "The average move since the open of the F&O stocks in that sector."],
      ["Does it work on a phone?", "Yes. It works in any browser, with nothing to install."],
    ],
  },
  {
    slug: "trading-journal",
    menu: "Trading journal",
    seoTitle: "Free Trading Journal for Indian Traders, with P&L Calendar | OrderBlocks",
    description: "A free trading journal for F&O traders in India: log trades, see net P&L after charges, a profit calendar, daily checklist, psychology notes, risk calculator and weekly review. Syncs across devices.",
    eyebrow: "Trading journal",
    title: "Trading journal for Indian F&O traders",
    intro: "Log every trade, see your real P&L after charges, and review your habits each week. Your journal is saved to your account and syncs across your devices.",
    app: "/app/journal",
    cta: "Open your journal",
    image: "/shots/app-journal.jpg",
    wide: true,
    alt: "The OrderBlocks trading journal with trades, P&L and filters",
    points: [
      ["Trade log", "Entry, exit, quantity, stop-loss, setup and emotion for every trade, with R-multiples."],
      ["P&L calendar", "Every trading day coloured by profit or loss, so streaks and bad days stand out."],
      ["Daily checklist and review", "A pre-market checklist, a daily review and psychology notes in one place."],
      ["Risk calculator", "Size a position from your stop-loss and the most you are willing to lose."],
    ],
    steps: [
      ["Before the open", "Tick your checklist and set your daily loss limit."],
      ["After each trade", "Log it while it is fresh: why you took it and how you felt."],
      ["Every weekend", "Review what to keep, what to fix and what to focus on next week."],
    ],
    faq: [
      ["Is the trading journal free?", "Yes. It comes with every account, including the free one."],
      ["Is my journal private?", "Yes. It is saved to your account and only you can see it. We never share it."],
      ["Does it sync between phone and computer?", "Yes. Sign in on any device and your journal is there."],
      ["Does it connect to my broker?", "No. You enter trades yourself. We never ask for broker logins."],
    ],
  },
];

export const featureBySlug = (slug: string) => FEATURE_PAGES.find((f) => f.slug === slug)!;
