import { all, run } from "./db";
import { resample, type Candle } from "./engine";
import type { Instrument } from "./universe";
import { upstoxCandles, upstoxReady, UpstoxLimited } from "./upstox";

// Candles come from Upstox when UPSTOX_ACCESS_TOKEN is set (licensed). Without it they come from Yahoo Finance's
// unofficial chart endpoint, which is fine for trying the app but not licensed for a product you sell.

export class RateLimited extends Error {}

const INDEX_SYMBOLS: Record<string, string> = { NIFTY: "^NSEI", BANKNIFTY: "^NSEBANK" };

export const source = () => (upstoxReady() ? "Upstox" : "Yahoo");

export async function fetchCandles(instrument: Instrument): Promise<Candle[]> {
  if (!upstoxReady()) return yahooCandles(instrument);
  try {
    return await upstoxCandles(instrument.symbol);
  } catch (e) {
    throw e instanceof UpstoxLimited ? new RateLimited() : e;
  }
}

async function yahooCandles({ symbol, index }: Instrument): Promise<Candle[]> {
  const name = encodeURIComponent(index ? INDEX_SYMBOLS[symbol] : `${symbol}.NS`);
  const res = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${name}?range=5d&interval=5m`, {
    headers: { "User-Agent": "node-client/1.0" },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (res.status === 429) throw new RateLimited();
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const result = (await res.json()).chart?.result?.[0];
  const q = result?.indicators?.quote?.[0];
  const times: number[] = result?.timestamp ?? [];
  const candles = times
    .map((t, i) => ({ t, o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i], v: q.volume?.[i] ?? 0 }))
    .filter((k) => k.o != null && k.h != null && k.l != null && k.c != null)
    // Skip the closing tick at 15:30 IST, and the empty candles while the closing auction runs.
    .filter((k) => (k.t + 19800) % 86400 < 55800 && (index || k.v > 0 || k.h > k.l));
  return resample(candles, 300);
}

export const saveCandles = (symbol: string, candles: Candle[]) =>
  run(
    "INSERT INTO candles VALUES (?, ?) ON CONFLICT (symbol) DO UPDATE SET data = excluded.data",
    symbol, JSON.stringify(candles),
  );

export const savedCandles = async () =>
  new Map((await all<{ symbol: string; data: string }>("SELECT symbol, data FROM candles")).map((r) => [r.symbol, JSON.parse(r.data) as Candle[]]));
