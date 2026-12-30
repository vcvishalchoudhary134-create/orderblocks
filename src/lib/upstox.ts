import type { Candle } from "./engine";
import { slot } from "./limiter";
import NSE from "./nse-stocks.json";
import KEYS from "./upstox-keys.json";

// Candles and prices from Upstox, a licensed source. Needs UPSTOX_ACCESS_TOKEN in .env.
// Upstox allows 50 calls a second, 500 a minute and 2,000 per 30 minutes; the limiter below stays under all three,
// so a full pass over every stock slows down instead of being refused, and stops when the wait would be long.

export class UpstoxLimited extends Error {}

export const upstoxReady = () => !!process.env.UPSTOX_ACCESS_TOKEN;
export const upstoxKey = (symbol: string) => (KEYS as Record<string, string>)[symbol] ?? (NSE as Record<string, string[]>)[symbol]?.[0];

const store = globalThis as unknown as { upstoxCalls?: number[]; upstoxHistory?: Map<string, { day: string; candles: Candle[] }> };
const calls = (store.upstoxCalls ??= []);
const history = (store.upstoxHistory ??= new Map());

const LIMITS: [number, number][] = [[1000, 20], [60_000, 400], [1_800_000, 1_850]];
// Just over a minute: enough for the first load of the day (two calls a stock) to finish in one go.
const MAX_WAIT = 65_000;

async function get<T>(path: string): Promise<T> {
  try {
    await slot(calls, LIMITS, MAX_WAIT);
  } catch {
    throw new UpstoxLimited();
  }
  const res = await fetch(`https://api.upstox.com${path}`, {
    headers: { Authorization: `Bearer ${process.env.UPSTOX_ACCESS_TOKEN}`, Accept: "application/json" },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (res.status === 429) throw new UpstoxLimited();
  const body = await res.json();
  if (!res.ok || body.status !== "success") throw new Error(`Upstox ${res.status}: ${body.errors?.[0]?.message ?? "error"}`);
  return body.data as T;
}

type Raw = [string, number, number, number, number, number, number];

// Upstox lists newest first. Keep only the regular session (09:15 to 15:29 IST).
const toCandles = (raw: Raw[]): Candle[] =>
  raw
    .map(([ts, o, h, l, c, v]) => ({ t: Date.parse(ts) / 1000, o, h, l, c, v }))
    .filter((k) => {
      const s = (k.t + 19800) % 86400;
      return s >= 33300 && s < 55800;
    })
    .sort((a, b) => a.t - b.t);

const istDate = (ms: number) => new Date(ms + 19800_000).toISOString().slice(0, 10);

// Candles that already reach into today came from a load made today, so their earlier sessions are complete and
// need not be fetched again by this server.
export function seedHistory(symbol: string, candles: Candle[]) {
  const today = istDate(Date.now());
  if (history.get(symbol)?.day === today || !candles.length || istDate(candles.at(-1)!.t * 1000) !== today) return;
  const past = candles.filter((k) => istDate(k.t * 1000) !== today);
  if (past.length) history.set(symbol, { day: today, candles: past });
}

// The previous four sessions are fetched once a day; today's candles on every refresh.
export async function upstoxCandles(symbol: string): Promise<Candle[]> {
  const key = encodeURIComponent(upstoxKey(symbol));
  const today = istDate(Date.now());
  let past = history.get(symbol);
  if (past?.day !== today) {
    const to = istDate(Date.now() - 86400_000);
    const from = istDate(Date.now() - 12 * 86400_000);
    const all = toCandles((await get<{ candles: Raw[] }>(`/v3/historical-candle/${key}/minutes/5/${to}/${from}`)).candles);
    const days = [...new Set(all.map((k) => istDate(k.t * 1000)))].slice(-4);
    past = { day: today, candles: all.filter((k) => days.includes(istDate(k.t * 1000))) };
    history.set(symbol, past);
  }
  const live = toCandles((await get<{ candles: Raw[] }>(`/v3/historical-candle/intraday/${key}/minutes/5`)).candles);
  const last = past.candles.at(-1)?.t ?? 0;
  return [...past.candles, ...live.filter((k) => k.t > last)];
}

// Last traded price of every stock in one call (up to 500 per request).
export async function upstoxPrices(symbols: string[]): Promise<Map<string, number>> {
  const bySymbol = new Map(symbols.map((s) => [upstoxKey(s), s]));
  const out = new Map<string, number>();
  for (let i = 0; i < symbols.length; i += 500) {
    const keys = symbols.slice(i, i + 500).map((s) => encodeURIComponent(upstoxKey(s))).join(",");
    const data = await get<Record<string, { last_price: number; instrument_token: string }>>(`/v3/market-quote/ltp?instrument_key=${keys}`);
    for (const q of Object.values(data)) {
      const symbol = bySymbol.get(q.instrument_token);
      if (symbol && q.last_price) out.set(symbol, q.last_price);
    }
  }
  return out;
}
