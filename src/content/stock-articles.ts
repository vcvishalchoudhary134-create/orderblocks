import names from "@/lib/nse-stocks.json";
import { INSTRUMENTS, NON_FNO } from "@/lib/universe";
import type { Article } from "./articles";
import { STOCK_COUNT } from "./site";

// One blog article per scanned stock, built from what we know about it: its name, sector and sector peers.
// Each says what OrderBlocks shows for that stock. None of them gives a view on the stock.

const DATE = "2026-12-10";

// What usually moves each sector together. General background, not a view on any stock.
const SECTOR_NOTE: Record<string, string> = {
  Banks: "Bank stocks tend to move with BANKNIFTY and react together to interest rate news, RBI policy and credit growth data.",
  Finance: "Lenders and finance companies often react together to interest rates, borrowing costs and credit quality news.",
  Insurance: "Insurance stocks tend to move together on regulatory changes, monthly premium data and market sentiment toward financials.",
  "Capital Mkts": "Exchanges, brokers and asset managers tend to rise and fall with market activity: trading volumes, new accounts and fund flows.",
  IT: "IT services stocks often move together on the rupee-dollar rate, US demand and quarterly results from the largest names.",
  Auto: "Carmakers and two-wheeler makers often react together to monthly sales numbers, fuel prices and rural demand.",
  "Auto Anc": "Auto component makers usually follow vehicle production and export demand, and often move with the automakers they supply.",
  Metals: "Metal stocks tend to move together with global metal prices, Chinese demand and the dollar.",
  Energy: "Oil, gas and refining stocks often react together to crude oil prices and government pricing decisions.",
  Power: "Power producers and utilities tend to move together on electricity demand, coal supply and tariff news.",
  Pharma: "Pharma stocks often react to US FDA inspection news, US generic pricing and the rupee.",
  Healthcare: "Hospital stocks tend to move on occupancy, expansion plans and sentiment toward healthcare services.",
  FMCG: "Consumer staples are usually steadier than the market, and react together to rural demand and raw material costs.",
  Consumer: "Consumer brands and retailers tend to move with spending trends, festive demand and input costs.",
  Cement: "Cement stocks often move together on construction activity, fuel costs and price changes across regions.",
  Infra: "Infrastructure stocks tend to react to government spending, order wins and interest rates.",
  "Cap Goods": "Capital goods makers often move together on order books, power and railway spending, and private investment.",
  Defence: "Defence stocks tend to react together to government orders, export news and budget allocations.",
  Realty: "Real estate stocks are sensitive to interest rates and housing sales, and often move as a group.",
  Telecom: "Telecom stocks tend to react to tariff changes, subscriber numbers and spectrum news.",
  "New Age": "Newer internet companies often move together on growth numbers, losses narrowing and sentiment toward tech listings.",
  Logistics: "Logistics and aviation stocks often react to fuel prices and the pace of trade and travel.",
  PSU: "Railway-linked public sector stocks tend to move together on government capital spending and order news.",
  Chemicals: "Chemical makers often react together to global chemical prices, Chinese supply and export demand.",
  Others: "Stocks outside the main groups move mostly on their own news, so the market and index matter more than a sector.",
  [NON_FNO]: "Stocks outside the F&O segment are usually traded less, so their moves can be sharper and spreads wider.",
};

const LIST = names as Record<string, string[]>;

// "ENVIRO INFRA ENGINEERS L" -> "Enviro Infra Engineers"; proper names are kept as they are.
export function companyName(symbol: string) {
  const raw = LIST[symbol]?.[1]?.trim();
  if (!raw) return symbol;
  if (raw !== raw.toUpperCase()) return raw;
  return raw.replace(/\s+(L|LT|LTD|LIMITED)\.?$/, "").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()).replace(/'S\b/g, "'s");
}

export const stockSlug = (symbol: string) =>
  `${symbol.toLowerCase().replace(/&/g, "-and-").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-order-blocks`;

function article(symbol: string, sector: string): Article {
  const name = companyName(symbol);
  const fno = sector !== NON_FNO;
  const peers = INSTRUMENTS.filter((i) => !i.index && i.sector === sector && i.symbol !== symbol).map((i) => i.symbol);
  const shown = peers.slice(0, 8);
  const note = SECTOR_NOTE[sector] ?? SECTOR_NOTE.Others;
  return {
    slug: stockSlug(symbol),
    title: `${symbol} order blocks: supply and demand zones for ${name}`,
    seoTitle: `${symbol} Order Blocks: Demand and Supply Zones`,
    description: `How OrderBlocks draws order block zones and liquidity levels for ${name} (NSE: ${symbol}) on 5 and 15 minute charts, and how to read it alongside the ${sector} ${fno ? "sector" : "group"}.`,
    topic: "Stocks",
    date: DATE,
    takeaways: [
      fno
        ? `${symbol} is one of the ${STOCK_COUNT} NSE F&O stocks that OrderBlocks scans and ranks about every 2 minutes.`
        : `${symbol} is outside the F&O segment. OrderBlocks shows its chart and zones in a separate Non-F&O group, without ranking it.`,
      `Its zones are drawn by the same written rule as every other stock, on 5 and 15 minute candles.`,
      `Read it with the ${sector} ${fno ? "sector" : "group"} and the market, not on its own.`,
    ],
    sections: [
      [`${symbol} on OrderBlocks`,
        fno
          ? `${name} trades on the NSE under the symbol ${symbol} and is part of the futures and options (F&O) segment. OrderBlocks places it in the ${sector} group. While the market is open, it is checked about every 2 minutes with the same rules as the other ${STOCK_COUNT - 1} F&O stocks, and it appears on the strength board whenever it is among the strongest on either side.`
          : `${name} trades on the NSE under the symbol ${symbol}. It has no futures or options, so it is not ranked with the F&O stocks. OrderBlocks still scans it and shows it in the Non-F&O group at the end of the sector list, with zones on its chart.`],
      [`How ${symbol}'s zones are drawn`,
        `A demand zone on ${symbol} is the last falling candle before a strong rise that closes above an earlier swing high. A supply zone is the last rising candle before a strong fall that closes below an earlier swing low. "Strong" is measured against ${symbol}'s own normal daily range, so a quiet day and a volatile day are judged fairly.`,
        `When a candle closes through the far side of a zone, the zone is removed. Recent highs and lows that price has not crossed again are drawn as dashed liquidity lines.`],
      [`Reading ${symbol} with its sector`,
        note,
        shown.length
          ? `Other stocks in the same group on OrderBlocks: ${shown.join(", ")}${peers.length > shown.length ? ` and ${peers.length - shown.length} more` : ""}. If most of them move with ${symbol}, the move probably has a shared cause. If ${symbol} moves alone, look for news about the company.`
          : `${symbol} has no peers in its group on OrderBlocks, so compare it with the index instead.`],
      [`A simple routine for ${symbol}`,
        `After the first 15 minutes, check how many F&O stocks are up and down, and how the ${sector} group is doing. Then open the ${symbol} chart, note the nearest zone below and above price, and how far price is from each. Write down the price that would prove your reading wrong before price gets there. If price never reaches the zone, there is nothing to do.`],
      ["What this page does not do",
        `This page explains how ${symbol} is shown on OrderBlocks. It is not a view on ${name}, a price target or a reason to buy or sell. Live zones and rankings are inside the app, and prices there can be delayed, so always confirm with your broker.`],
    ],
    faq: [
      [`Is ${symbol} in the NSE F&O segment?`, fno ? `Yes. ${symbol} has futures and options on the NSE, which is why it is ranked on OrderBlocks.` : `No. ${symbol} has no futures or options. OrderBlocks shows its chart and zones without ranking it.`],
      [`Where can I see ${symbol}'s zones live?`, `Inside OrderBlocks: search ${symbol} or open it from the strength board. Every chart opens with its zones already drawn.`],
      [`Does OrderBlocks give ${symbol} tips or targets?`, "No. It draws zones and ranks stocks by published rules. It never says what to buy or sell."],
      [`Which sector is ${symbol} in on OrderBlocks?`, `${sector}. Its sector move is the average move of the F&O stocks in that group.`],
    ],
    related: [...peers.slice(0, 3).map((p) => `/articles/${stockSlug(p)}` as const), "/order-block-charts", "/blog/what-is-an-order-block", "/market-map"],
  };
}

let cache: Article[] | undefined;

// Every scanned stock, A to Z.
export const stockArticles = () =>
  (cache ??= INSTRUMENTS.filter((i) => !i.index).sort((a, b) => a.symbol.localeCompare(b.symbol)).map((i) => article(i.symbol, i.sector)));
