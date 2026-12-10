// Downloads the current list of NSE F&O stocks from Upstox into src/lib/stocks.json.
// NSE changes the list every few months: run "npm run update-stocks", then rebuild.
import { writeFileSync } from "node:fs";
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
for (const c of all) if (c.segment === "NSE_EQ" && stocks.has(c.trading_symbol)) keys[c.trading_symbol] = c.instrument_key;
const missing = [...stocks].filter((s) => !keys[s]);
if (missing.length) console.warn(`No cash-market key for: ${missing.join(", ")}`);
writeFileSync("src/lib/upstox-keys.json", JSON.stringify(keys, null, 1) + "\n");
