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

// Candles are kept in the database so a restarted server (or a fresh serverless instance) has data at once.
// Writes are batched and at most every 10 minutes per stock: 220 separate large writes at once filled the
// connection pool and made every other query wait until it timed out.
const SAVE_EVERY = 10 * 60_000;
const BATCH = 20;
const saves = globalThis as unknown as { candleSaves?: { pending: Map<string, Candle[]>; savedAt: Map<string, number>; flushing: Promise<void> | null } };
const queue = (saves.candleSaves ??= { pending: new Map(), savedAt: new Map(), flushing: null });

// Stored as [t, o, h, l, c, v] rows, about half the size of objects with names.
const pack = (candles: Candle[]) => JSON.stringify(candles.map((k) => [k.t, k.o, k.h, k.l, k.c, k.v]));
const unpack = (data: string): Candle[] =>
  (JSON.parse(data) as (Candle | number[])[]).map((k) => (Array.isArray(k) ? { t: k[0], o: k[1], h: k[2], l: k[3], c: k[4], v: k[5] } : k));

export function saveCandles(symbol: string, candles: Candle[]) {
  if (Date.now() - (queue.savedAt.get(symbol) ?? 0) < SAVE_EVERY) return;
  queue.savedAt.set(symbol, Date.now());
  queue.pending.set(symbol, candles);
}

// Writes the waiting candles, 20 stocks per statement, one statement at a time.
export function flushCandles(): Promise<void> {
  return (queue.flushing ??= (async () => {
    try {
      while (queue.pending.size) {
        const batch = [...queue.pending].slice(0, BATCH);
        for (const [symbol] of batch) queue.pending.delete(symbol);
        try {
          await run(
            `INSERT INTO candles VALUES ${batch.map(() => "(?, ?)").join(", ")} ON CONFLICT (symbol) DO UPDATE SET data = excluded.data`,
            ...batch.flatMap(([symbol, candles]) => [symbol, pack(candles)]),
          );
        } catch {
          for (const [symbol] of batch) queue.savedAt.delete(symbol); // tried again with the next refresh
        }
      }
    } finally {
      queue.flushing = null;
    }
  })());
}

export const savedCandles = async () =>
  new Map((await all<{ symbol: string; data: string }>("SELECT symbol, data FROM candles")).map((r) => [r.symbol, unpack(r.data)]));
