import { STOCK_COUNT } from "./site";
import type { LinkHref } from "./links";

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
    seoTitle: "Order Block Scanner and Screener for NSE F&O | OrderBlocks",
    description: `Live order block scanner and screener for all ${STOCK_COUNT} NSE F&O stocks: the strongest intraday buyers and sellers, their supply and demand zones and liquidity levels, updated about every 2 minutes.`,
    eyebrow: "Live scanner",
    title: "Order block scanner and screener for NSE F&O stocks",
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
      ["How much does the order block scanner cost?", "It starts with a 30-day Starter plan, then Pro monthly or yearly. Every plan is a one-time payment and none renews by itself."],
      ["Is this an order block screener or a scanner?", "Both words describe it. It checks every F&O stock again and again like a scanner, and one tick narrows the list to the stocks at their zone, like a screener. There are no formulas to write."],
      ["How often does the scanner update?", "About every 2 minutes while the NSE market is open. Prices can be delayed, so confirm them with your broker."],
      ["Does it give buy or sell signals?", "No. It ranks stocks and marks zones with fixed, published rules. It never tells you what to trade."],
      ["Which stocks does it cover?", `All ${STOCK_COUNT} stocks in the NSE F&O segment, plus NIFTY and BANKNIFTY for context.`],
    ],
  },
  {
    slug: "order-block-charts",
    menu: "Order block charts",
    seoTitle: "Order Block Live Chart: NIFTY and F&O Stocks | OrderBlocks",
    description: "Order block live charts for NIFTY, BANKNIFTY and NSE F&O stocks: supply and demand zones and liquidity levels drawn for you on 5, 15 and 60 minute candles.",
    eyebrow: "See the zone",
    title: "Order block live charts for NIFTY and F&O stocks",
    intro: "See where the last strong move began, and how far price is from it now. Every chart opens with its supply and demand zones already drawn, so you spend your time deciding, not drawing boxes.",
    app: "/app",
    cta: "Open a chart",
    image: "/shots/chart.png",
    alt: "Stock chart with shaded demand and supply zones",
    points: [
      ["Demand and supply zones", "Drawn from the last opposite candle before a strong move: the order block."],
      ["Fresh and tested", "A zone price has come back to is marked, so you know which ones are untouched."],
      ["Liquidity lines", "Highs and lows price has not taken out yet, where stop-losses tend to sit."],
      ["5, 15 and 60 minute candles", "Switch timeframes; the zones are recalculated for each one."],
    ],
    steps: [
      ["Find the strong move", "A move that is large for that stock and closes beyond an earlier swing."],
      ["Mark the last opposite candle", "The last red candle before a strong rise (demand) or green before a strong fall (supply)."],
      ["Watch the return", "When price comes back to the zone, you see it on the chart and in the scanner."],
    ],
    faq: [
      ["What is an order block?", "The last opposite-coloured candle before a strong move. Traders watch it because price often reacts when it returns there."],
      ["Is an order block the same as a supply or demand zone?", "Closely related. A demand zone sits below price and a supply zone above; an order block is one precise way to draw them."],
      ["Can I see order blocks on a NIFTY chart?", "Yes. NIFTY and BANKNIFTY open as charts with their zones drawn by the same rules as the stocks."],
      ["Are the charts live?", "They update while the NSE market is open. Prices can be delayed, so check them with your broker before you act."],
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
    seoTitle: "Trading Journal for Indian Traders, with P&L Calendar | OrderBlocks",
    description: "A trading journal for F&O traders in India: log trades, see net P&L after charges, a profit calendar, daily checklist, psychology notes, risk calculator and weekly review. Syncs across devices.",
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
      ["Is the trading journal included?", "Yes. It comes with every plan, Starter included."],
      ["Is my journal private?", "Yes. It is saved to your account and only you can see it. We never share it."],
      ["Does it sync between phone and computer?", "Yes. Sign in on any device and your journal is there."],
      ["Does it connect to my broker?", "No. You enter trades yourself. We never ask for broker logins."],
    ],
  },
];

export const featureBySlug = (slug: string) => FEATURE_PAGES.find((f) => f.slug === slug)!;

// The longer sections of each feature page: who it is for, a worked example, the manual way compared,
// what it does not do, more questions, and which pages to read next.
export type FeatureMore = {
  audience: [string, string][];
  example: { title: string; note: string; steps: [string, string][] };
  byHand: [task: string, manual: string, here: string][];
  limits: string[];
  faq: [string, string][];
  related: LinkHref[];
};

export const FEATURE_MORE: Record<string, FeatureMore> = {
  scanner: {
    audience: [
      ["Intraday F&O traders", "Who want the day's strongest stocks in front of them by 9:45, not after an hour of flicking through charts."],
      ["Swing traders", "Who look for stocks pulling back to a zone formed during a strong move, on 15 minute candles."],
      ["Option buyers", "Who want to start from a stock that is already moving cleanly before choosing a strike."],
      ["Learners", "Who want to see order blocks and liquidity on real NSE charts every day, with the rules written down."],
    ],
    example: {
      title: "A morning with the scanner",
      note: "An illustration of the steps, not a record of a real trade or a recommendation.",
      steps: [
        ["9:45", "The market map shows 140 stocks up and 70 down, with banks and metals leading."],
        ["9:50", "The bullish side of the strength board has two banks and a metal stock in its top five."],
        ["9:55", "The first bank opens with a fresh demand zone 0.6% below price. Nothing to do yet."],
        ["11:20", "With \"Only stocks at their zone\" ticked, the same bank appears: price is now inside its zone. What you do next is your decision."],
      ],
    },
    byHand: [
      ["Find today's strongest stocks", "Open 200+ charts one by one", "Ranked on one screen, updated about every 2 minutes"],
      ["Mark the zone", "Draw boxes by hand, differently each time", "Drawn by the same written rule on every chart"],
      ["Know when price is at a zone", "Keep checking charts all day", "One tick lists only stocks at their zone now"],
      ["Check the market's direction", "Compare the index with a few heavyweights", "Breadth and sectors on the market map"],
    ],
    limits: [
      "It does not tell you to buy or sell anything, and it never places orders.",
      "Prices can be delayed. Always confirm the price with your broker before acting.",
      "A strong stock today can reverse tomorrow; the ranking describes what has already happened.",
      "Stocks outside the F&O segment can be opened from search as charts, but are not ranked.",
    ],
    faq: [
      ["Do I need to install anything?", "No. It runs in any browser on a phone or a computer."],
      ["Can I see stocks outside F&O?", "Yes. Search any NSE stock to open its chart with zones. Only F&O stocks are ranked."],
    ],
    related: ["/strength-board", "/market-map", "/order-block-charts", "/how-it-works", "/blog/a-daily-routine", "/blog/read-the-market-first"],
  },
  "order-block-charts": {
    audience: [
      ["Traders who use supply and demand", "And want the same zones drawn the same way on every stock, without drawing them by hand."],
      ["Price action learners", "Who want to see order blocks, fresh and tested zones and liquidity sweeps on live charts."],
      ["Anyone checking a level", "Who wants to know how far price is from the nearest zone before deciding anything."],
    ],
    example: {
      title: "Reading one chart",
      note: "An illustration of how to read the chart, not a signal.",
      steps: [
        ["The strong move", "A stock rises 2.5% in an hour and closes above the morning high."],
        ["The zone", "The last red candle before that rise becomes the demand zone, shaded below price."],
        ["The liquidity line", "The day's low, not yet crossed again, shows as a dashed line under the zone."],
        ["The return", "In the afternoon price comes back into the zone. The chart marks it as tested once it leaves again."],
      ],
    },
    byHand: [
      ["Find the zone", "Scroll back and guess which candle started the move", "Found by a fixed rule on every chart"],
      ["Know if it is still valid", "Remember whether price closed through it", "Removed automatically once a candle closes through"],
      ["See liquidity", "Mark old highs and lows yourself", "Dashed lines at levels not yet taken out"],
      ["Check another timeframe", "Redraw everything on 15 minutes", "Switch timeframe and the zones are recalculated"],
    ],
    limits: [
      "Zones come from price candles only, not from exchange order books.",
      "A zone is an area to watch, not a prediction that price will turn there.",
      "Very new listings may have too little history for zones to form.",
    ],
    faq: [
      ["Which timeframes are there?", "5 minute and 15 minute candles. The zones are worked out separately for each."],
      ["Can I change how zones are drawn?", "No. Every chart uses the same published rule, so the zones are comparable between stocks."],
    ],
    related: ["/how-it-works", "/blog/what-is-an-order-block", "/blog/how-to-read-the-chart", "/blog/what-liquidity-means", "/scanner", "/strength-board"],
  },
  "strength-board": {
    audience: [
      ["Momentum traders", "Who only want to look at stocks that have moved cleanly in one direction today."],
      ["Option buyers", "Who prefer a stock that is trending over one that is swinging up and down."],
      ["Watchlist builders", "Who want a short list of names to follow for the rest of the session."],
    ],
    example: {
      title: "How two stocks score",
      note: "Made-up numbers to show the rule.",
      steps: [
        ["Stock A", "Up 3% from the open, with a normal day of 2%, and it has kept nearly all of the move. Score: high."],
        ["Stock B", "Also up 3%, but it went up 5% first and gave back 2%. It kept less, so it scores lower."],
        ["Stock C", "Up 1% after swinging 4% both ways. Choppy, so it does not make the board."],
      ],
    },
    byHand: [
      ["Find the strongest stocks", "Sort a watchlist by % change", "Ranked by move against a normal day, and how much was kept"],
      ["Skip choppy stocks", "Open each chart to check", "Scored lower automatically"],
      ["See where volume traded", "Add a volume profile to each chart", "Shown behind every stock on the board"],
    ],
    limits: [
      "The score describes today's move so far. It does not predict the rest of the day.",
      "Rankings jump around in the first 15 to 30 minutes, before the leaders settle.",
      "A stock at the top of the board may already be far from any zone.",
    ],
    faq: [
      ["Why not just sort by % change?", "% change ignores how volatile a stock normally is and how much of the move it gave back. The score accounts for both."],
      ["How many stocks are ranked?", `All ${STOCK_COUNT} F&O stocks are scored; the top 20 on each side are shown.`],
    ],
    related: ["/scanner", "/market-map", "/how-it-works", "/blog/the-first-return-to-a-zone", "/blog/order-blocks-for-option-buyers", "/order-block-charts"],
  },
  "market-map": {
    audience: [
      ["Index and option traders", "Who want to know whether a NIFTY move is broad or carried by a few heavyweights."],
      ["Sector rotation watchers", "Who follow which groups are leading and which are lagging during the day."],
      ["Stock pickers", "Who want a stock that is moving with its sector and the market, not against them."],
    ],
    example: {
      title: "Two kinds of day",
      note: "Illustrations of how the map can look.",
      steps: [
        ["A broad day", "Most dots sit on one side and nearly every sector bar points the same way. Many stocks share the move."],
        ["A narrow day", "NIFTY is up, but the dots pile up near zero and only one or two sectors are green. A few heavyweights carry the index."],
        ["A stock alone", "One dot far away from its sector usually has its own news. Check before reading anything into it."],
      ],
    },
    byHand: [
      ["Check breadth", "Count gainers and losers on the exchange site", "Up against down, shown live"],
      ["Compare sectors", "Open each sector index", "Every sector's average move side by side"],
      ["Spot the outliers", "Not practical by hand", "Every stock's path since the open on one chart"],
    ],
    limits: [
      "Sector moves are averages of the F&O stocks in that sector, not official sector indices.",
      "Breadth only counts F&O stocks, not the whole exchange.",
      "It shows what has happened since the open. It does not forecast the close.",
    ],
    faq: [
      ["Is NIFTY on the map?", "Yes. NIFTY and BANKNIFTY are drawn for comparison next to the stocks."],
      ["Are non-F&O stocks on the map?", "No. Breadth and sectors use F&O stocks only, so the picture stays comparable day to day."],
    ],
    related: ["/scanner", "/strength-board", "/blog/read-the-market-first", "/blog/a-daily-routine", "/how-it-works", "/order-block-charts"],
  },
  "trading-journal": {
    audience: [
      ["Traders who repeat mistakes", "And want to see, in numbers, which setups and habits are costing them money."],
      ["Traders who use several devices", "And want one journal on the phone during the day and on the computer at night."],
      ["Anyone building a routine", "With a checklist before the open and a review after the close."],
    ],
    example: {
      title: "One trade, logged",
      note: "Made-up numbers to show what is recorded.",
      steps: [
        ["Entry", "Bought 200 at 500 with a stop at 495, setup \"first return\", feeling: calm."],
        ["Exit", "Sold at 510. Gross profit ₹2,000; the journal shows the net after charges."],
        ["R-multiple", "Risked ₹5 a share to make ₹10: a 2R trade."],
        ["Weekend review", "\"First return\" trades: 8 taken, 5 winners, net positive. Keep doing it."],
      ],
    },
    byHand: [
      ["Record trades", "A spreadsheet you stop updating", "A form built for F&O trades, on any device"],
      ["See real P&L", "Work out charges yourself", "Net P&L after charges"],
      ["Spot bad habits", "Rarely done", "Filters by setup and emotion, and a weekly review"],
      ["Size a position", "Calculator and guesswork", "Risk calculator from stop-loss and loss limit"],
    ],
    limits: [
      "It does not import trades from your broker; you enter them yourself.",
      "Charges are estimates. Your broker's contract note is the final word.",
      "It records your decisions. It does not grade them or suggest trades.",
    ],
    faq: [
      ["Can other members see my trades?", "No. Your journal is visible only to you, and it is never shown on the site or in the Telegram group."],
      ["What happens to my journal when my plan ends?", "It stays saved in your account and is there again when you renew."],
    ],
    related: ["/blog/position-size-and-journal", "/blog/a-daily-routine", "/scanner", "/pricing", "/strength-board", "/about"],
  },
};
