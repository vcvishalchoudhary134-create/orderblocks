// Downloads the current list of NSE F&O stocks from Upstox into src/lib/stocks.json.
// NSE changes the list every few months: run "npm run update-stocks", then rebuild.
import { readFileSync, writeFileSync } from "node:fs";

// Stocks without futures and options that are still scanned, under "Non-F&O". Add symbols as NSE writes them.
const EXTRA_STOCKS: string[] = JSON.parse(readFileSync("src/lib/extra-stocks.json", "utf8"));
import { gunzipSync } from "node:zlib";

type Contract = {
  segment: string;
  instrument_type: string;
  underlying_type?: string;
  underlying_symbol: string;
  trading_symbol: string;
  instrument_key: string;
};

const res = await fetch("https://assets.upstox.com/market-quote/instruments/exchange/NSE.json.gz");
if (!res.ok) throw new Error(`Upstox answered ${res.status}`);
const all: Contract[] = JSON.parse(gunzipSync(Buffer.from(await res.arrayBuffer())).toString());
const stocks = new Set(
  all
    .filter((c) => c.segment === "NSE_FO" && c.instrument_type === "FUT" && c.underlying_type === "EQUITY")
    .map((c) => c.underlying_symbol),
);
if (stocks.size < 100) throw new Error(`Only ${stocks.size} stocks found, so the old list was kept.`);
writeFileSync("src/lib/stocks.json", JSON.stringify([...stocks].sort(), null, 1) + "\n");
console.log(`Saved ${stocks.size} F&O stocks.`);

// Upstox's id for each stock's cash market, which its candle and quote APIs need.
const keys: Record<string, string> = { NIFTY: "NSE_INDEX|Nifty 50", BANKNIFTY: "NSE_INDEX|Nifty Bank" };
// Only the share itself (series EQ or BE): a company can have bonds listed under the same symbol.
for (const c of all) if (c.segment === "NSE_EQ" && (c.instrument_type === "EQ" || c.instrument_type === "BE") && (stocks.has(c.trading_symbol) || EXTRA_STOCKS.includes(c.trading_symbol))) keys[c.trading_symbol] = c.instrument_key;
const missing = [...stocks, ...EXTRA_STOCKS].filter((s) => !keys[s]);
if (missing.length) console.warn(`No cash-market key for: ${missing.join(", ")}`);
writeFileSync("src/lib/upstox-keys.json", JSON.stringify(keys, null, 1) + "\n");

// Every stock traded on NSE's cash market (series EQ and BE), so any of them can be searched and charted.
const nse: Record<string, [string, string]> = {};
for (const c of all as (Contract & { name?: string; short_name?: string })[])
  if (c.segment === "NSE_EQ" && (c.instrument_type === "EQ" || c.instrument_type === "BE"))
    nse[c.trading_symbol] = [c.instrument_key, c.short_name || c.name || c.trading_symbol];
if (Object.keys(nse).length < 1000) throw new Error("Too few NSE stocks found, so the old list was kept.");
writeFileSync("src/lib/nse-stocks.json", JSON.stringify(nse) + "\n");
console.log(`Saved ${Object.keys(nse).length} NSE stocks for search.`);
